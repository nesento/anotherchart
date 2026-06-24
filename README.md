# AnotherChart

A lightweight, modular, **multi-chart-type** visualization library built on
[Chart.js](https://www.chartjs.org/) v4 + TypeScript.

The first chart type is **`TimelineChart`** — a multi-dimensional time-series
chart inspired by the classic Google Finance interface: mixed line/bar series on
a shared time axis, automatic dual Y-axes, a dual-canvas range navigator, and
pinned lettered annotations whose comments render in *your* HTML.

> Built so new chart types (e.g. sankey) drop into `src/charts/<type>/` without
> touching existing code. See [ARCHITECTURE.md](ARCHITECTURE.md).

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
  `Date.parse`-able string.
- **Auto multi-Y-axis**: series with very different magnitudes (e.g. 0–100 vs
  0–1,000,000) are placed on separate left/right axes automatically. Use
  `yAxisGroup` to force series onto a shared axis.
- **Navigator**: the strip below the chart shows 100% of the data; drag its
  handles to resize the window or drag the window body to pan. It drives the main
  chart's visible range.
- **Annotations**: lettered flags are painted on the canvas and anchored to a
  series' line. Hover/click fires `onMarkerActive` with the payload — **the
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

## License

MIT
