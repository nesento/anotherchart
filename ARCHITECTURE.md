# AnotherChart — Architecture & Build Plan

> Design doc for approval. No implementation lands until this is signed off.
> Decisions locked: **Vanilla TS core**, **date-fns** adapter, **plan-first** delivery,
> **`anotherchart` = a multi-chart library** (timeline first; sankey & others later),
> true **time axis** for bars.

---

## 1. Design Principles

1. **A library of charts, not one chart.** `anotherchart` exports many chart classes
   (`TimelineChart` now, `SankeyChart` etc. later). Each chart type is self-contained;
   adding one must not touch existing ones.
2. **Shared core, isolated charts.** Anything common (lifecycle, events, container
   mgmt, time/color utils) lives in `core/` + `shared/`. Chart-specific code lives only
   under `charts/<type>/`.
3. **Chart.js is a dependency, never forked.** Extend only via its public plugin +
   options API. No core patches — per PRD §4.
4. **One small facade per chart type.** Consumers instantiate `new TimelineChart(...)`.
   Internals stay private.
5. **Canvas for pixels, DOM for richness.** Flags painted on canvas; full comment
   content lives in the host app's HTML, reached via a callback (`extra.md`).
6. **Typed & strict.** `strict: true`. Public types are the contract.

---

## 2. Folder Layout (scalable to N chart types)

```
AnotherChart/
├── package.json                # name: "anotherchart"
├── tsconfig.json
├── vite.config.ts              # dev server + library build
├── index.html                  # demo / playground entry
├── demo/
│   ├── main.ts                 # exercises TimelineChart with mock data
│   └── style.css
├── src/
│   ├── index.ts                # PUBLIC BARREL: re-exports every chart + shared types
│   │
│   ├── core/                   # ── shared by ALL chart types ──
│   │   ├── BaseChart.ts        # abstract facade: container, lifecycle, destroy()
│   │   ├── EventEmitter.ts     # tiny typed on/off/emit
│   │   └── types.ts            # cross-chart types (Timestamp, ChartEvents, base config)
│   │
│   ├── shared/                 # ── pure, chart-agnostic helpers ──
│   │   ├── time.ts             # timestamp parsing/normalization
│   │   └── color.ts            # default palette / color assignment
│   │
│   └── charts/                 # ── one folder per chart type; fully isolated ──
│       └── timeline/           # THE first chart type (current PRD scope)
│           ├── TimelineChart.ts    # facade (extends BaseChart) — the public class
│           ├── types.ts            # timeline-only types (Dataset, Annotation, …)
│           ├── DataPipeline.ts     # Phase 1: ingest → Chart.js datasets
│           ├── ScaleManager.ts     # Phase 1: auto multi-Y-axis allocation
│           ├── ChartEngine.ts      # Phase 2: owns the Chart.js instance
│           ├── navigator/
│           │   └── Navigator.ts    # Phase 3: dual-canvas range selector
│           └── annotations/
│               ├── MarkerPlugin.ts # Phase 4: Chart.js plugin (afterDraw/afterEvent)
│               ├── collision.ts    # pure: vertical stacking math
│               └── hitTest.ts      # pure: bounding-box hover/click
│       # └── sankey/  ← future: drop in here, nothing above changes
│
└── tests/
    ├── shared/time.test.ts
    └── charts/timeline/
        ├── collision.test.ts
        ├── hitTest.test.ts
        └── DataPipeline.test.ts
```

**Scalability contract:** to add a new chart (e.g. sankey) you create
`src/charts/sankey/SankeyChart.ts`, add one line to `src/index.ts`, and reuse `core/` +
`shared/`. No existing file is modified. `tests/` mirrors `src/` so test location is
predictable.

**Naming:** the *library* is `anotherchart`; the first *chart class* is `TimelineChart`
(matches the PRD's "timeline charting"). Alternative name `TimeSeriesChart` if you prefer
— say so, else I use `TimelineChart`.

---

## 3. Public API (the contract)

```ts
import { TimelineChart } from 'anotherchart';

const chart = new TimelineChart(container, {
  datasets:    [...],          // Dataset[]
  annotations: [...],          // Annotation[]  (optional)
  navigator:   true,           // boolean | NavigatorOptions
  onMarkerActive: (m) => {},   // hover/click on a flag -> your HTML panel
});

chart.setDatasets(datasets);            // replace all series
chart.addDataset(dataset);              // append one series
chart.setAnnotations(annotations);      // replace all flags
chart.setSubrange(start, end);          // programmatic viewport (timestamps)
chart.resetSubrange();                  // back to full range
chart.on('markerActive', cb);           // event API (mirrors onMarkerActive)
chart.update();                         // re-render after external mutation
chart.destroy();                        // tear down canvas + listeners
```

`BaseChart` provides `destroy()`, `on/off/emit`, container handling — so every future
chart type inherits the same lifecycle and event ergonomics for free.

### Shared types (`src/core/types.ts`)
```ts
export type Timestamp = number | string;   // epoch ms or ISO string
export interface BaseChartConfig { /* container-level opts common to all charts */ }
```

### Timeline types (`src/charts/timeline/types.ts`)
```ts
export type SeriesType = 'line' | 'bar';
export interface DataPoint { timestamp: Timestamp; value: number; }

export interface Dataset {
  id: string;                 // stable unique key
  type: SeriesType;           // 'line' | 'bar'
  data: DataPoint[];
  label?: string;             // legend/tooltip text (defaults to id)
  color?: string;             // defaults to palette
  yAxisGroup?: string;        // share a Y-axis with same-group series; auto if omitted
}

export interface Annotation {
  id: string;
  datasetId: string;          // which series the stem anchors to
  timestamp: Timestamp;       // X position
  label: string;              // short glyph on canvas: "A", "B"...
  title?: string;             // passed through to onMarkerActive
  body?: string;              // full comment — rendered by YOUR html, not us
}

export interface AnnotationPayload {  // what onMarkerActive receives
  id: string; datasetId: string; label: string;
  title?: string; body?: string;
  anchor: { x: number; y: number };   // pixel position, for popover placement
}

export interface NavigatorOptions {
  height?: number;            // px, default 64
  handleColor?: string;
  initialRange?: [Timestamp, Timestamp];
}

export interface TimelineConfig extends BaseChartConfig {
  datasets?: Dataset[];
  annotations?: Annotation[];
  navigator?: boolean | NavigatorOptions;
  onMarkerActive?: (m: AnnotationPayload) => void;
}
```

---

## 4. How each PRD phase is implemented (all under `charts/timeline/`)

### Phase 1 — Data pipeline (`DataPipeline.ts`, `ScaleManager.ts`)
- Normalize every `DataPoint.timestamp` to epoch ms via `shared/time.ts`.
- Map each `Dataset` → a Chart.js dataset on a shared time X-axis (`type: 'time'`, date-fns).
- **`ScaleManager`**: groups series by `yAxisGroup`; ungrouped series with very different
  magnitudes get separate Y-scales (left/right then stacked) so 0–100 and 0–1,000,000
  overlay cleanly (FR-1.3).

### Phase 2 — Mixed render + shared tooltip (`ChartEngine.ts`)
- Single canvas, `line` + `bar` coexist (Chart.js native). **Bars stay on the true time
  axis** (your call).
- Tooltip `mode:'index', intersect:false` → one tooltip listing **all** series at the
  cursor's X (FR-2.2).

### Phase 3 — Navigator (`navigator/Navigator.ts`)
- Second short Chart.js canvas under the main one, showing 100% of data, axes/tooltips off.
- Two draggable **HTML** handles overlaid (absolute-positioned) — simpler hit-handling
  than canvas drag.
- Drag → % → timestamps → `main.setSubrange(start,end)` (FR-3.3). Debounced.

### Phase 4 — Marker overlay (`annotations/*`)
- `MarkerPlugin` (Chart.js plugin):
  - `afterDraw`: `x = scales.x.getPixelForValue(ts)`, anchor Y on the series line; paint
    stem + lettered head.
  - `collision.ts`: flags within **16px** on X get `Yoffset = Ybase − index·flagHeight`
    (FR-4.2).
  - `afterEvent`: `hitTest.ts` bounding-box check; on match set `cursor:pointer`, fire
    `onMarkerActive`, suppress the default tooltip, and **never** force a full re-render
    (perf rule, Risk 1).

---

## 5. Stack & Tooling

| Concern | Choice | Note |
|---|---|---|
| Language | TypeScript 5.x, `strict` | PRD §4 |
| Chart core | chart.js v4 | declared as **peerDependency** |
| Time axis | date-fns + chartjs-adapter-date-fns | locked |
| Build/dev | **Vite** | dev server + `vite build --lib` → ESM + UMD + `.d.ts` |
| Tests | **Vitest** | pure-math modules first |

---

## 6. Build Order (phase-gated, each a checkpoint)

1. **Scaffold** — package.json (`anotherchart`), tsconfig, vite, `core/BaseChart` +
   `EventEmitter`, empty `TimelineChart` + types, demo renders an empty chart.
2. **Phase 1+2** — DataPipeline + ScaleManager + ChartEngine → multi-dataset mixed
   line/bar with shared tooltip. *Checkpoint: demo shows real data.*
3. **Phase 3** — Navigator + subrange. *Checkpoint: dragging handles zooms main chart.*
4. **Phase 4** — MarkerPlugin + collision + hitTest + `onMarkerActive`. *Checkpoint:
   flags render, hover fires callback into a demo side panel.*
5. **Polish** — tests for pure modules, README, throttling per Risk 1.

I pause for your review after each checkpoint.

---

## 7. Resolved decisions
- npm name: **`anotherchart`** (multi-chart library; timeline is chart #1).
- Bars: **true time axis** (no category spacing).
- Future charts (sankey, …): added under `src/charts/<type>/`, zero changes to existing
  code — enforced by the layout in §2.
