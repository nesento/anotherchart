# AnotherChart

## Why AnotherChart?
 Back in the day I loved browsing stock prices with Google Finance. What I appreciated most wasn't just the charts—it was how easy it was to navigate through time while seeing the events that influenced the market. 

When Google discontinued that experience, I always hoped to find something that could bring back that same feeling: a chart where time-series data and related events are naturally connected, making exploration simple and enjoyable.

TimelineChart, starting point for AnotherChart, is my attempt to recreate that experience. It's inspired by the classic Google Finance charts, whose ideas were later adopted by many other charting applications. 

---

A lightweight, modular, **multi-chart-type** visualization library built on
[Chart.js](https://www.chartjs.org/) v4 + TypeScript.

The first chart type is **`TimelineChart`** — a multi-dimensional time-series
chart inspired by the classic Google Finance interface: mixed line/bar series on
a shared time axis, automatic dual Y-axes, a dual-canvas range navigator, and
pinned lettered annotations whose comments render in *your* HTML.

> Built so new chart types (e.g. sankey) drop into `src/charts/<type>/` without
> touching existing code.

## Documentation

Full guides live in [`docs/`](docs/README.md):

- **[Getting started](docs/getting-started.md)** — install, first chart, framework integration
- **[Series: data, axes & styling](docs/series.md)** — data shape, multi-Y-axis, interpolation, fill, line/point style
- **[Annotations](docs/annotations.md)** — pinned comment flags + the decoupled callback pattern
- **[Navigator & toolbar](docs/controls.md)** — range selector, presets, toggles
- **[API reference](docs/api-reference.md)** — full config, methods, events, types
- **[Recipes](docs/recipes.md)** — price chart, dual-scale, deploy markers, live updates

---

## Install

```bash
npm install anotherchart chart.js
```

`chart.js` is a **peer dependency** — you control its version. The date-fns time
adapter is bundled, so you don't configure one.

---

## Quick start

```ts
import { TimelineChart } from 'anotherchart';

const chart = new TimelineChart('#chart', {
  datasets: [
    { id: 'sales',   type: 'line', label: 'Total sales ($)',     data: salesPoints },
    { id: 'traffic', type: 'bar',  label: 'Web traffic (clicks)', data: trafficPoints },
  ],
  annotations: [
    { id: 'm1', datasetId: 'sales', timestamp: '2026-01-20', label: 'A',
      title: 'Deploy v2.1', body: 'Checkout rewrite shipped.' },
  ],
  navigator: true,
  onMarkerActive: (m) => {
    // The library hands you the data; render it however you like.
    myPanel.show(m.title, m.body, m.anchor);
  },
});
```

> The container needs a height (the chart fills it). In the demo it's a
> `position: relative` box with a fixed height.

---

## Concepts

- **Datasets** carry `{ timestamp, value }` points. `timestamp` is epoch ms or any
  `Date.parse`-able string. Each series accepts optional **styling**:

  ```ts
  {
    id: 'sales', type: 'line', data: points, color: '#dc2626',
    // interpolation
    tension: 0.35,                 // 0 straight .. ~0.4 smooth
    cubicInterpolationMode: 'monotone',
    stepped: false,                // or 'before' | 'after' | 'middle'
    // fill
    fill: 'gradient',              // true (solid) | 'gradient' (fades down)
    fillOpacity: 0.25,
    // line & points
    lineWidth: 2,
    borderDash: [6, 4],            // dashed
    pointStyle: 'circle',
    pointRadius: 0,                // lines default to 0 (no markers)
    highlightLastPoint: true,      // single dot at the latest value
  }
  ```
- **Auto multi-Y-axis**: series with very different magnitudes (e.g. 0–100 vs
  0–1,000,000) are placed on separate left/right axes automatically. Use
  `yAxisGroup` to force series onto a shared axis.
- **Navigator**: the strip below the chart shows 100% of the data; drag its
  handles to resize the window or drag the window body to pan. It drives the main
  chart's visible range, shows a minimal time axis, and **auto-aligns its plot
  edges to the main chart's plot area** (so the handles line up under the data,
  not under the Y-axis).
- **Annotations**: lettered flags are painted on the canvas and anchored to a
  series' line. Each flag can set its own badge `color` and `textColor`.
  Hover/click fires `onMarkerActive` with the payload — **the
  library never renders the comment UI**, keeping styling fully in your hands.
  Flags within 16px auto-stack vertically. Flags ride along with their series —
  hiding a series in the legend hides its flags — and `setAnnotationsVisible()`
  toggles all of them at once.

---

## API

### `new TimelineChart(target, config)`
`target`: a CSS selector string or an `HTMLElement`.

| `config` field   | Type                                   | Notes |
|------------------|----------------------------------------|-------|
| `datasets`       | `Dataset[]`                            | Series to plot. |
| `annotations`    | `Annotation[]`                         | Optional flags. |
| `navigator`      | `boolean \| NavigatorOptions`          | Show the range navigator. |
| `onMarkerActive` | `(m: AnnotationPayload) => void`       | Hover/click on a flag. |
| `showAnnotations`| `boolean`                              | Initial flag visibility (default `true`). |
| `maxTimeTicks`   | `number`                               | Max time-axis labels before thinning (default `8`). |
| `xLabelBackground`| `boolean \| string`                   | Background band behind x-axis labels (`true` = light gray). |
| `toolbar`        | `boolean \| ToolbarOptions`            | Built-in top toolbar (range presets + toggles). |

### Toolbar (`toolbar`)

A Google-Finance-style row above the chart: range quick-select buttons on the
left, on/off toggles on the right.

```ts
toolbar: {
  // Range buttons. Omit for intelligent defaults based on the data span
  // (always includes "Max"). Each preset shows the last `durationMs` of data.
  rangePresets: [
    { label: '1W', durationMs: 7 * 86400000 },
    { label: '1M', durationMs: 30 * 86400000 },
    { label: 'Max' },              // no durationMs => full range
  ],                               // or `false` to hide the range row entirely
  // Comments on/off button. false hides it; an object customizes its text.
  annotationsToggle: { onText: 'Hide comments', offText: 'Show comments' },
  // Range-selector (navigator) on/off button. Enabling implies a navigator.
  navigatorToggle: { label: 'Range selector' },
}
```

`toolbar: true` uses all defaults. Buttons carry `anotherchart-*` class names if
you want to restyle them via CSS.

### Methods (chainable)
```ts
chart.setDatasets(datasets);     // replace all series
chart.addDataset(dataset);       // append one series
chart.setAnnotations(anns);      // replace flags (repaints, no full rebuild)
chart.setAnnotationsVisible(on); // toggle all flags on/off
chart.setSubrange(start, end);   // set visible window by timestamp
chart.resetSubrange();           // back to full range
chart.getDatasets();             // read-only copy
chart.getAnnotations();          // read-only copy
chart.update();                  // re-render after external mutation
chart.on('markerActive', cb);    // event API (mirrors onMarkerActive)
chart.destroy();                 // tear down canvas + listeners
```

### Types
See [`src/charts/timeline/types.ts`](src/charts/timeline/types.ts) — `Dataset`,
`Annotation`, `AnnotationPayload`, `NavigatorOptions`, `TimelineConfig`.

---

## Development

```bash
npm install
npm run dev          # Vite dev server for the demo (http://localhost:5173)
npm test             # Vitest (pure modules: scales, range, collision, hit-test)
npm run typecheck    # tsc --noEmit, strict
npm run build        # dist/ -> ESM + UMD + .d.ts
```

Run the dev server and open **`/examples/`** for the live examples gallery
(each example has Preview / Code / Data tabs).

### Demo site

A multi-page demo site (landing → per-chart pages, e.g. **AnotherChart →
TimelineChart**) lives in `site/` and deploys to GitHub Pages:

```bash
npm run dev:site     # develop the site
npm run build:site   # build to site-dist/
```

A GitHub Actions workflow (`.github/workflows/pages.yml`) publishes it on every
push to `main` (enable Pages → "GitHub Actions" in the repo settings).

### Windows demo helpers
No admin or execution-policy change needed — the `.cmd` wrappers bypass policy
for that one call:

- Double-click `scripts/start-demo.cmd` / `scripts/stop-demo.cmd`, or
- `npm run demo:start` / `npm run demo:stop`

---

## Project layout

```
src/
├── core/      BaseChart, EventEmitter, shared types   (every chart type)
├── shared/    time, color                             (pure, chart-agnostic)
└── charts/
    └── timeline/   TimelineChart + DataPipeline + ScaleManager + ChartEngine
        ├── navigator/     dual-canvas range selector
        └── annotations/   marker plugin + collision + hit-test
```

## Contributing

Contributions are welcome! See **[CONTRIBUTING.md](CONTRIBUTING.md)** for how to
set up the project, the coding conventions, the checks your change must pass
(typecheck · tests · build), and the branch/PR workflow. Bug reports and feature
requests use the [issue templates](.github/ISSUE_TEMPLATE).

## License

Released under the [MIT License](LICENSE) © 2026 Nesento.

AnotherChart builds on [Chart.js](https://www.chartjs.org/) (also MIT), which you
install as a peer dependency.
