# API reference

All exports come from the package root:

```ts
import {
  TimelineChart,
  type TimelineConfig,
  type Dataset,
  type Annotation,
  type AnnotationPayload,
  // ...types below
} from 'anotherchart';
```

## `new TimelineChart(target, config?)`

| Param    | Type                      | Notes |
|----------|---------------------------|-------|
| `target` | `HTMLElement \| string`   | A container element or a CSS selector. Must have a height. Throws if a selector matches nothing. |
| `config` | `TimelineConfig`          | Optional. |

### `TimelineConfig`

| Field             | Type                              | Default | Notes |
|-------------------|-----------------------------------|---------|-------|
| `datasets`        | `Dataset[]`                       | `[]`    | Series to plot. |
| `annotations`     | `Annotation[]`                    | `[]`    | Pinned flags. |
| `navigator`       | `boolean \| NavigatorOptions`     | `false` | Range-selector strip. |
| `toolbar`         | `boolean \| ToolbarOptions`       | `false` | Top control row. |
| `onMarkerActive`  | `(m: AnnotationPayload) => void`  | —       | Hover/click on a flag. |
| `showAnnotations` | `boolean`                         | `true`  | Initial flag visibility. |
| `maxTimeTicks`    | `number`                          | `8`     | Max x-axis labels before thinning. |
| `xLabelBackground`| `boolean \| string`               | —       | Band behind x-axis labels (`true` = light gray). |

## Methods

All mutators return `this` (chainable) unless noted.

| Method | Description |
|--------|-------------|
| `setDatasets(datasets: Dataset[])` | Replace all series. |
| `addDataset(dataset: Dataset)` | Append one series. |
| `getDatasets(): Dataset[]` | Read-only copy of current series. |
| `setAnnotations(anns: Annotation[])` | Replace flags (repaints, no full rebuild). |
| `getAnnotations(): Annotation[]` | Read-only copy of current flags. |
| `setAnnotationsVisible(visible: boolean)` | Toggle all flags on/off. |
| `setNavigatorVisible(visible: boolean)` | Show/hide the navigator strip. |
| `setSubrange(start: Timestamp, end: Timestamp)` | Set the visible window by timestamp. |
| `applyLastRange(durationMs: number)` | Show the last `durationMs` of data. |
| `resetSubrange()` | Restore the full time range. |
| `update()` | Re-render after mutating data in place. |
| `on(event, handler)` / `off(event, handler)` | Subscribe / unsubscribe to events. |
| `destroy(): void` | Tear down canvas, listeners, and created DOM. |

## Events

| Event | Payload | Fired when |
|-------|---------|------------|
| `markerActive` | `AnnotationPayload` | A flag is hovered or clicked. |

```ts
chart.on('markerActive', (m) => { /* ... */ });
```

## Types

```ts
type Timestamp = number | string; // epoch ms or Date.parse-able string
type SeriesType = 'line' | 'bar';

interface DataPoint { timestamp: Timestamp; value: number; }

interface Dataset {
  id: string;
  type: SeriesType;
  data: DataPoint[];
  label?: string;
  color?: string;
  yAxisGroup?: string;
  // interpolation (line)
  tension?: number;
  cubicInterpolationMode?: 'default' | 'monotone';
  stepped?: boolean | 'before' | 'after' | 'middle';
  // fill (line)
  fill?: boolean | 'gradient';
  fillOpacity?: number;
  // line & point style
  lineWidth?: number;
  borderDash?: number[];
  pointStyle?: PointStyle;       // Chart.js point style
  pointRadius?: number;
  highlightLastPoint?: boolean;
}

interface Annotation {
  id: string;
  datasetId: string;
  timestamp: Timestamp;
  label: string;
  color?: string;
  textColor?: string;
  title?: string;
  body?: string;
}

interface AnnotationPayload {
  id: string;
  datasetId: string;
  label: string;
  title?: string;
  body?: string;
  anchor: { x: number; y: number };
}

interface NavigatorOptions {
  height?: number;
  handleColor?: string;
  initialRange?: [Timestamp, Timestamp];
}

interface RangePreset {
  label: string;
  durationMs?: number; // omit for the full range
}

interface ToggleButtonOptions {
  label?: string;   // static text + active-state highlight
  onText?: string;  // text when on
  offText?: string; // text when off
}

interface ToolbarOptions {
  rangePresets?: RangePreset[] | false;            // false hides the row
  annotationsToggle?: boolean | ToggleButtonOptions;
  navigatorToggle?: boolean | ToggleButtonOptions;
}
```

## Notes & limits

- **Container height is required** (responsive canvas fills its parent).
- `chart.js` is a **peer dependency** (`^4`); the date-fns adapter is bundled.
- AnotherChart is a **curated facade** over Chart.js — it exposes a deliberate
  subset, not the full Chart.js option surface.
