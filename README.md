# Voces Access & Impact — ZIP3 Contributions Map

Single‑page visualization focused on contributions with two interactive views:
- ZIP3 choropleth (default) for spatial distribution across Wisconsin ZIP3 regions
- Payment Method view (donut chart) showing share of total by payment type

The page uses a modern dark UI, a centered header with summary and a view toggle, responsive SVG with portrait optimizations, hover tooltips, and zoom/pan on the map.

## Quick Start

- Prereqs: Node.js 18+ and npm
- Install: `npm install`
- Dev server: `npm run dev` (Vite)
- Build: `npm run build` → static files in `dist/`
- Preview build: `npm run preview`

## Data Inputs

- `src/data/ContributionReport.csv`
  - Expected columns: `Date Received`, `Amount`, `Home Zip/Postal`, `Payment Method`
  - ZIP3 is derived from the first 3 digits of a normalized ZIP5 (non‑digits stripped, left‑padded to 5).
- `src/data/zip3-wi.topo.json`
  - TopoJSON with a `zip3` object containing features with `properties.zip3`.
  - If you need to regenerate this file, see `scripts/build-zip3.js` (requires network/offline sources depending on your workflow).

## Key Considerations

- UI/UX
  - Dark theme with high‑contrast typography, centered header, and card layout.
  - Two visualization modes with a toggle: ZIP3 map and Payment Method donut.
  - Responsive SVG via dynamic `viewBox`; adjusts for portrait/smaller screens to a taller aspect ratio (better vertical fit).
  - Colorblind‑friendly `Viridis` scale for the map; `Tableau10` categorical palette for methods.
  - Hover tooltip shows ZIP3/method, total, and share of overall contributions; tooltip is clamped within the container.
  - Zoom and pan on the map layer; legend/UI remain fixed for readability.

- Accessibility
  - SVG includes `role="img"` and an `aria-label`.
  - Tooltip uses `role="tooltip"` and toggles `aria-hidden`.
  - Toggle buttons expose `aria-pressed` state; current interactions are pointer‑based. Consider keyboard affordances (e.g., zoom reset, focus outlines) if needed.

- Data handling
  - CSV is parsed client‑side; for very large datasets consider pre‑aggregation or server‑side filtering to keep load times and memory modest.
  - Amounts are summed per ZIP3; legend domain scales to the maximum observed value at runtime.
  - Payment Method view aggregates sums by `Payment Method` and shows share of total.

- Performance
  - D3 draws one path per ZIP3 region; typical counts are manageable. For heavier layers, consider simplifying geometries further.

- Deployment
  - Output is a static site; can be hosted on Netlify, GitHub Pages, S3, etc.
  - If deploying under a subpath, configure Vite `base` as needed.

## Controls

- View toggle in the header switches between:
  - Map: ZIP3 choropleth of total contributions, with zoom/pan and legend.
  - By Payment Type: Donut chart of share by payment method, with labels and legend.

## Project Structure (relevant files)

- `index.html` — Page layout with header, summary, map container, tooltip element.
- `src/main.js` — Loads data, computes summary, renders choropleth, legend, tooltip, and zoom.
- `src/main.js` also wires the view toggle and renders the Payment Method donut chart.
- `src/styles.css` — Dark theme, layout, tooltip, and legend styles.
- `src/data/` — CSV and TopoJSON inputs.
- `scripts/build-zip3.js` — Utility to prepare ZIP3 TopoJSON (optional).

## Customization

- Colors: change D3 interpolator in `src/main.js` (e.g., `d3.interpolateMagma`) and CSS variables in `src/styles.css`.
- Interactions: adjust/remove zoom, add a reset button, enable click‑to‑select behavior, or keyboard navigation.
- Metrics: replace the fill metric (e.g., count of contributions instead of sum of `Amount`).
- Payment Method view: swap the donut for a horizontal bar chart if you prefer more precise comparisons and easier label reading on smaller screens.

## Known Next Steps (optional)

- Add zoom reset control and keyboard shortcuts.
- Expose a dropdown to switch metrics or filter dates.
- Provide mobile‑friendly touch targets and a sticky legend on small screens.
- Collapse or reposition the donut legend for phones (e.g., below chart) if needed.
