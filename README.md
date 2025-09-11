# Voces de la Frontera — ZIP3 Contributions Map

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
