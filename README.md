# Voces Access & Impact — ZIP3 Contributions Map

Single‑page visualization focused on a Wisconsin ZIP3 choropleth of total contributions. The page has a modern dark UI, responsive SVG, hover tooltip, and zoom/pan.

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
  - Dark theme with high‑contrast typography and a card layout.
  - Responsive SVG via `viewBox`; scales to container width.
  - Colorblind‑friendly `Viridis` scale for the choropleth.
  - Hover tooltip shows ZIP3, total, and share of overall contributions.
  - Zoom and pan applied to the map layer; legend/UI stays fixed.

- Accessibility
  - SVG includes `role="img"` and an `aria-label`.
  - Tooltip uses `role="tooltip"` and toggles `aria-hidden`.
  - Current interactions are pointer‑based; consider keyboard affordances (e.g., zoom reset button, keyboard navigation) if needed.

- Data handling
  - CSV is parsed client‑side; for very large datasets consider pre‑aggregation or server‑side filtering to keep load times and memory modest.
  - Amounts are summed per ZIP3; legend domain scales to the maximum observed value at runtime.

- Performance
  - D3 draws one path per ZIP3 region; typical counts are manageable. For heavier layers, consider simplifying geometries further.

- Deployment
  - Output is a static site; can be hosted on Netlify, GitHub Pages, S3, etc.
  - If deploying under a subpath, configure Vite `base` as needed.

## Project Structure (relevant files)

- `index.html` — Page layout with header, summary, map container, tooltip element.
- `src/main.js` — Loads data, computes summary, renders choropleth, legend, tooltip, and zoom.
- `src/styles.css` — Dark theme, layout, tooltip, and legend styles.
- `src/data/` — CSV and TopoJSON inputs.
- `scripts/build-zip3.js` — Utility to prepare ZIP3 TopoJSON (optional).

## Customization

- Colors: change D3 interpolator in `src/main.js` (e.g., `d3.interpolateMagma`) and CSS variables in `src/styles.css`.
- Interactions: adjust or remove zoom, add a reset button, or enable click‑to‑select behavior.
- Metrics: replace the fill metric (e.g., count of contributions instead of sum of `Amount`).

## Known Next Steps (optional)

- Add zoom reset control and keyboard shortcuts.
- Expose a dropdown to switch metrics or filter dates.
- Provide mobile‑friendly touch targets and a sticky legend on small screens.

