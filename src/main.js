import './styles.css';
import * as d3 from "d3";
import * as topojson from "topojson-client";

const contribUrl = new URL("./data/ContributionReport.csv", import.meta.url).href;
const zip3TopoUrl = new URL("./data/zip3-wi.topo.json", import.meta.url).href;

const [contributions, zip3Topo] = await Promise.all([
  d3.csv(contribUrl, d => {
    const date = d3.timeParse("%Y-%m-%d")(d["Date Received"]);
    const amount = +d.Amount;
    const zipRaw = (d["Home Zip/Postal"] || "").replace(/\D/g, "");
    const zip5 = zipRaw.padStart(5, "0").slice(0, 5);
    const zip3 = zip5.slice(0, 3);
    const method = (d["Payment Method"] || "Unknown").trim() || "Unknown";
    return date && amount && zip3 ? { date, amount, zip3, method } : null;
  }).then(rows => rows.filter(Boolean)),
  d3.json(zip3TopoUrl)
]);

// Formats
const fmtAmt = d3.format("$,.0f");
const fmtPct = d3.format(".1f");

// Summary text
(() => {
  const total = d3.sum(contributions, d => d.amount) || 0;
  const zips = new Set(contributions.map(d => d.zip3));
  const dates = contributions.map(d => d.date).sort((a,b)=>a-b);
  const dateFmt = d3.timeFormat("%b %d, %Y");
  const summary = `Total ${fmtAmt(total)} from 19 ZIP3s` + (dates.length ? ` (${dateFmt(dates[0])} – ${dateFmt(dates[dates.length-1])})` : "");
  const el = document.getElementById('summary');
  if (el) el.textContent = summary;
})();

// State + controls
let mode = 'map';
const btnMap = document.getElementById('mode-map');
const btnMethod = document.getElementById('mode-method');
function updateButtons(){
  const isMap = mode === 'map';
  btnMap.classList.toggle('active', isMap);
  btnMethod.classList.toggle('active', !isMap);
  btnMap.setAttribute('aria-pressed', String(isMap));
  btnMethod.setAttribute('aria-pressed', String(!isMap));
}
btnMap?.addEventListener('click', ()=>{ if(mode!== 'map'){ mode='map'; updateButtons(); render(); }});
btnMethod?.addEventListener('click', ()=>{ if(mode!== 'method'){ mode='method'; updateButtons(); render(); }});

const svg = d3.select("#zip3map");
svg.attr('tabindex','0'); // focusable for keyboard zoom/pan
const statusEl = document.getElementById('a11y-status');
const btnZoomIn = document.getElementById('zoom-in');
const btnZoomOut = document.getElementById('zoom-out');
const btnZoomReset = document.getElementById('zoom-reset');

let zoomBehavior = null;
let currentTransform = d3.zoomIdentity;

function computeSize(){
  const isPortrait = window.matchMedia('(max-width: 640px), (orientation: portrait)').matches;
  // Use a taller aspect for portrait/small screens
  const w = isPortrait ? 700 : 960;
  const h = isPortrait ? 980 : 520;
  return { width: w, height: h };
}

// Tooltip positioning helper (keeps tooltip inside container)
function placeTooltip(event, tooltipSel){
  const container = document.getElementById('map-container');
  const rect = container.getBoundingClientRect();
  const tt = tooltipSel.node();
  const ttW = tt.offsetWidth || 0;
  const ttH = tt.offsetHeight || 0;
  const margin = 8;
  let x = event.clientX - rect.left;
  let y = event.clientY - rect.top;
  x = Math.max(margin, Math.min(rect.width - ttW - margin, x));
  y = Math.max(margin + ttH, Math.min(rect.height - margin, y));
  tooltipSel.style('left', `${x}px`).style('top', `${y}px`);
}

function render(){
  const { width, height } = computeSize();
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  svg.on('.zoom', null);
  svg.selectAll('*').remove();
  const mapMode = mode === 'map';
  setZoomControlsEnabled(mapMode);
  if(mapMode) renderMap(width, height); else renderMethod(width, height);
}

function renderMap(width, height){
  // Aggregate total contribution amount by ZIP3
  const amountByZip3 = d3.rollup(contributions, v => d3.sum(v, d => d.amount), d => d.zip3);
  const totalAmt = d3.sum(amountByZip3.values());

  const zip3 = topojson.feature(zip3Topo, zip3Topo.objects.zip3);

  const projection = d3.geoAlbersUsa();
  const path = d3.geoPath(projection);
  projection.fitSize([width, height], zip3);

  const maxAmt = d3.max(zip3.features, f => amountByZip3.get(f.properties.zip3) || 0) || 1;
  const color = d3.scaleSequential().domain([0, maxAmt]).interpolator(d3.interpolateViridis);

  const mapLayer = svg.append("g").attr("class", "map-layer");
  const uiLayer = svg.append("g").attr("class", "ui-layer");

  const tooltip = d3.select('#tooltip');

  mapLayer.selectAll("path.zip3")
    .data(zip3.features)
    .join("path")
    .attr("class", "zip3")
    .attr("d", path)
    .attr("fill", f => color(amountByZip3.get(f.properties.zip3) || 0))
    .attr("stroke", "#0b0d12")
    .attr("stroke-width", 0.5)
    .on("mouseenter", function(){
      d3.select(this).attr("stroke", "#fff").attr("stroke-width", 1.2);
      tooltip.attr('aria-hidden', 'false');
    })
    .on("mousemove", function(event, f){
      const amt = amountByZip3.get(f.properties.zip3) || 0;
      const pct = totalAmt ? (amt/totalAmt*100) : 0;
      tooltip.html(`<strong>ZIP3 ${f.properties.zip3}</strong><br>${fmtAmt(amt)} (${fmtPct(pct)}%)`);
      placeTooltip(event, tooltip);
    })
    .on("mouseleave", function(){
      d3.select(this).attr("stroke", "#0b0d12").attr("stroke-width", 0.5);
      tooltip.attr('aria-hidden', 'true');
    });

  // Legend
  const legendX = 20, legendY = 20;
  const legendW = 260, legendH = 12, steps = 8;
  const gradId = "grad-zip3";
  const defs = svg.append("defs");
  const lg = defs.append("linearGradient").attr("id", gradId).attr("x1", "0%").attr("x2", "100%");
  d3.range(0, steps).forEach(i => {
    lg.append("stop")
      .attr("offset", `${(i/(steps-1))*100}%`)
      .attr("stop-color", color((i/(steps-1))*maxAmt));
  });
  uiLayer.append("text").attr("class","legend-title").attr("x", legendX).attr("y", legendY-6).text("Total Contributions");
  uiLayer.append("rect").attr("x", legendX).attr("y", legendY).attr("width", legendW).attr("height", legendH).attr("rx", 3).attr("fill", `url(#${gradId})`);
  const scale = d3.scaleLinear().domain([0, maxAmt]).range([legendX, legendX + legendW]);
  const axis = d3.axisBottom(scale).ticks(5).tickSize(4).tickFormat(d3.format("$,.2s"));
  uiLayer.append("g").attr("class", "legend-axis").attr("transform", `translate(0, ${legendY+legendH})`).call(axis);

  // Zoom/pan
  zoomBehavior = d3.zoom().scaleExtent([1, 8]).on("zoom", (event) => {
    currentTransform = event.transform;
    mapLayer.attr("transform", currentTransform);
    announce(`Zoom ${Math.round(currentTransform.k*100)}%`);
  });
  svg.call(zoomBehavior);
  wireZoomControls();
}

function renderMethod(width, height){
  // Aggregate by payment method
  const amountByMethod = d3.rollups(contributions, v => d3.sum(v, d => d.amount), d => d.method)
    .map(([method, amount]) => ({ method, amount }))
    .sort((a,b)=>d3.descending(a.amount, b.amount));

  const total = d3.sum(amountByMethod, d => d.amount) || 1;

  const radius = Math.min(width, height) * 0.42;
  const cx = width/2, cy = height/2 + 10;
  const arc = d3.arc().innerRadius(radius*0.55).outerRadius(radius);
  const pie = d3.pie().value(d => d.amount).sort(null);
  const color = d3.scaleOrdinal(d3.schemeTableau10).domain(amountByMethod.map(d=>d.method));

  const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);

  const tooltip = d3.select('#tooltip');

  g.selectAll('path.slice')
    .data(pie(amountByMethod))
    .join('path')
    .attr('class','slice')
    .attr('fill', d => color(d.data.method))
    .attr('d', arc)
    .on('mouseenter', function(){ tooltip.attr('aria-hidden','false'); })
    .on('mousemove', function(event, d){
      const pct = (d.data.amount/total)*100;
      tooltip.html(`<strong>${d.data.method}</strong><br>${fmtAmt(d.data.amount)} (${fmtPct(pct)}%)`);
      placeTooltip(event, tooltip);
    })
    .on('mouseleave', function(){ tooltip.attr('aria-hidden','true'); });

  // Labels
  const labelArc = d3.arc().innerRadius(radius*0.68).outerRadius(radius*0.68);
  g.selectAll('text.label')
    .data(pie(amountByMethod))
    .join('text')
    .attr('class','label')
    .attr('transform', d => `translate(${labelArc.centroid(d)})`)
    .attr('text-anchor','middle')
    .attr('dy','0.32em')
    .style('fill','#e6e9ef')
    .style('font-size','12px')
    .text(d => {
      const pct = (d.data.amount/total)*100;
      return pct >= 6 ? `${d.data.method} · ${fmtPct(pct)}%` : '';
    });

  // Title
  svg.append('text')
    .attr('x', 20)
    .attr('y', 28)
    .attr('class','legend-title')
    .text('Contributions by Payment Method');

  // Legend
  const legend = svg.append('g').attr('transform', `translate(${width - 260}, 60)`);
  const rowH = 18;
  amountByMethod.forEach((d, i) => {
    legend.append('rect').attr('x',0).attr('y', i*rowH - 10).attr('width',12).attr('height',12).attr('rx',2).attr('fill', color(d.method));
    const pct = (d.amount/total)*100;
    legend.append('text').attr('x', 18).attr('y', i*rowH).attr('dominant-baseline','middle').style('fill','#cbd3df').style('font-size','12px')
      .text(`${d.method} — ${fmtAmt(d.amount)} (${fmtPct(pct)}%)`);
  });
}

// Initial render
render();

// Re-render on resize/orientation changes (debounced)
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(render, 120);
});

// Zoom controls helpers
function setZoomControlsEnabled(enabled){
  [btnZoomIn, btnZoomOut, btnZoomReset].forEach(btn => {
    if(!btn) return;
    btn.disabled = !enabled;
    btn.setAttribute('aria-disabled', String(!enabled));
  });
}

function wireZoomControls(){
  if(!(btnZoomIn && btnZoomOut && btnZoomReset)) return;
  btnZoomIn.onclick = () => { if(zoomBehavior) svg.transition().duration(180).call(zoomBehavior.scaleBy, 1.25); };
  btnZoomOut.onclick = () => { if(zoomBehavior) svg.transition().duration(180).call(zoomBehavior.scaleBy, 0.8); };
  btnZoomReset.onclick = () => { if(zoomBehavior) svg.transition().duration(180).call(zoomBehavior.transform, d3.zoomIdentity); };

  // Keyboard support on SVG
  svg.on('keydown', (event) => {
    if(mode !== 'map' || !zoomBehavior) return;
    const key = event.key;
    if(key === '+' || key === '=' ) { svg.transition().duration(120).call(zoomBehavior.scaleBy, 1.2); event.preventDefault(); announce('Zoom in'); }
    else if(key === '-' || key === '_') { svg.transition().duration(120).call(zoomBehavior.scaleBy, 0.83); event.preventDefault(); announce('Zoom out'); }
    else if(key === '0') { svg.transition().duration(120).call(zoomBehavior.transform, d3.zoomIdentity); event.preventDefault(); announce('Reset zoom'); }
    else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)){
      const step = 40/currentTransform.k; // consistent pan regardless of zoom
      const dx = key==='ArrowLeft'?-step:key==='ArrowRight'?step:0;
      const dy = key==='ArrowUp'?-step:key==='ArrowDown'?step:0;
      svg.transition().duration(100).call(zoomBehavior.translateBy, dx, dy);
      event.preventDefault();
      announce('Pan');
    }
  });
}

function announce(msg){
  if(!statusEl) return;
  statusEl.textContent = msg;
}
