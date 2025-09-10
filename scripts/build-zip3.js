#!/usr/bin/env node
// Build a TopoJSON for Wisconsin ZIP3 areas from Census ZCTA GeoJSON
// Outputs: src/data/zip3-wi.topo.json

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as topo from 'topojson-server';
import * as simplify from 'topojson-simplify';
import * as tclient from 'topojson-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUT_PATH = path.resolve(__dirname, '../src/data/zip3-wi.topo.json');
// Wisconsin ZIP code polygons (ZCTA-like) from OpenDataDE repo
const GEO_URL = 'https://raw.githubusercontent.com/OpenDataDE/State-zip-code-GeoJSON/master/wi_wisconsin_zip_codes_geo.min.json';

function isWIzip3(zcta) {
  // Accept ZIPs starting with 530..549 (WI)
  const zip = String(zcta);
  const zip3 = zip.slice(0, 3);
  const n = Number(zip3);
  return n >= 530 && n <= 549;
}

async function main() {
  console.log('Downloading ZCTA GeoJSON...');
  const res = await fetch(GEO_URL);
  if (!res.ok) throw new Error(`Failed to download: ${res.status}`);
  const gj = await res.json();

  // Determine property that holds the 5-digit ZIP code
  const propGuess = (props) => props.ZCTA5CE20 || props.ZCTA5CE10 || props.ZCTA5 || props.GEOID10 || props.ZIP || props.zip || props.ZCTA;
  const feats = gj.features.filter(f => {
    const zip5 = String(propGuess(f.properties) || '');
    return zip5 && isWIzip3(zip5);
  }).map(f => {
    const zip5 = String(propGuess(f.properties));
    return { type: 'Feature', properties: { zip: zip5, zip3: zip5.slice(0,3) }, geometry: f.geometry };
  });

  // Build Topology with a single object "zip3", dissolving by first 3 digits
  console.log(`Filtering to WI ZIPs: ${feats.length} ZCTAs`);
  const featuresByZip3 = new Map();
  for (const f of feats) {
    const { zip3 } = f.properties;
    const copy = f;
    if (!featuresByZip3.has(zip3)) featuresByZip3.set(zip3, []);
    featuresByZip3.get(zip3).push(copy);
  }

  // Create GeoJSON with one MultiPolygon per ZIP3 by merging geometries at topology stage
  const geo = { type: 'FeatureCollection', features: [] };
  const asMulti = (geom) => {
    if (!geom) return null;
    if (geom.type === 'MultiPolygon') return geom;
    if (geom.type === 'Polygon') return { type: 'MultiPolygon', coordinates: [geom.coordinates] };
    return null;
  };
  for (const [zip3, list] of featuresByZip3) {
    // Build a temporary topology per ZIP3 so we can merge arcs
    const tmpTopo = topo.topology({ parts: { type: 'FeatureCollection', features: list } });
    let merged = tclient.mergeArcs(tmpTopo, tmpTopo.objects.parts.geometries);
    if (!merged || !merged.coordinates) {
      // Fallback: concatenate polygons into a MultiPolygon
      const polys = [];
      for (const f of list) {
        const mg = asMulti(f.geometry);
        if (mg) polys.push(...mg.coordinates);
      }
      merged = { type: 'MultiPolygon', coordinates: polys };
    }
    geo.features.push({ type: 'Feature', properties: { zip3 }, geometry: merged });
  }

  // Convert to single topology and simplify
  console.log('Building topology...');
  let topology = topo.topology({ zip3: geo }, 1e4);
  topology = simplify.presimplify(topology);
  topology = simplify.simplify(topology, 0.0005);

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(topology));
  console.log(`Wrote ${OUT_PATH}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
