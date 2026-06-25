# Series: data, axes & styling

A **dataset** is one series on the chart. You pass an array of them via
`datasets`, and can swap them later with `setDatasets()` / `addDataset()`.

## Data shape

```ts
interface Dataset {
  id: string;              // stable, unique — used by annotations & updates
  type: 'line' | 'bar';
  data: { timestamp: string | number; value: number }[];
  label?: string;          // legend/tooltip text (defaults to id)
  color?: string;          // hex; defaults to a palette color
  yAxisGroup?: string;     // see "Multiple Y-axes" below
  // ...styling fields, see below
}
```

### Timestamps

`timestamp` is either **epoch milliseconds** (a number) or any
**`Date.parse`-able string** (ISO is safest):

```ts
data: [
  { timestamp: '2026-01-01T00:00:00Z', value: 10 }, // ISO string
  { timestamp: 1767312000000,          value: 12 }, // epoch ms
]
```

An unparseable string throws at render time, so normalize your inputs.

## Mixed line + bar

Each series sets its own `type`, so lines and bars coexist on one time axis:

```ts
datasets: [
  { id: 'revenue', type: 'line', data: revenue },
  { id: 'orders',  type: 'bar',  data: orders },
]
```

## Multiple Y-axes (automatic)

Series with very different magnitudes would flatten each other on a shared axis.
AnotherChart handles this automatically:

- Series are **bucketed by order of magnitude**; very different scales (e.g. a
  0–100 series and a 0–1,000,000 series) get **separate Y-axes** (left, then
  right, then stacked), so both read clearly.
- Similar-scale series **share** an axis.

To force series onto the **same** axis regardless of scale, give them a shared
`yAxisGroup`:

```ts
datasets: [
  { id: 'tempIn',  type: 'line', data: a, yAxisGroup: 'temp' },
  { id: 'tempOut', type: 'line', data: b, yAxisGroup: 'temp' }, // same axis as tempIn
]
```

## Styling

All styling is **per series**, so you can mix styles freely on one chart.

### Interpolation (lines)

```ts
{ tension: 0.35 }                       // 0 = straight, ~0.4 = smooth
{ cubicInterpolationMode: 'monotone' }  // smooth without overshoot
{ stepped: 'before' }                   // step chart: true | 'before' | 'after' | 'middle'
```

### Area fill (lines)

```ts
{ fill: true }            // solid translucent fill of the series color
{ fill: 'gradient' }      // fades from the color (top) to transparent (bottom)
{ fill: 'gradient', fillOpacity: 0.4 }  // control the top opacity (default 0.25)
```

### Line & point style

```ts
{ lineWidth: 3 }              // thickness (maps to Chart.js borderWidth)
{ borderDash: [6, 4] }        // dashed; [2, 3] looks dotted
{ pointStyle: 'circle' }      // 'circle' | 'rect' | 'triangle' | ...
{ pointRadius: 3 }            // marker size; lines default to 0 (no markers)
{ highlightLastPoint: true }  // a single dot at the latest value (Google-Finance style)
```

### Combining styles on one chart

```ts
datasets: [
  // plain thin solid line
  { id: 'temperature', type: 'line', data: temp, lineWidth: 2 },
  // thicker dotted line + gradient fill — same chart
  { id: 'humidity', type: 'line', data: hum, lineWidth: 3, borderDash: [2, 3], fill: 'gradient' },
]
```

## Updating data

```ts
chart.setDatasets(newDatasets);  // replace all series
chart.addDataset(oneSeries);     // append a series
chart.getDatasets();             // read-only copy of the current series
chart.update();                  // re-render after mutating in place
```

## The time-axis labels

Date labels are **thinned automatically** when they would crowd, always keeping
the first and last visible tick. Tune the cap with `maxTimeTicks` (default `8`):

```ts
new TimelineChart('#chart', { datasets, maxTimeTicks: 6 });
```

Optionally put a background band behind the x-axis labels:

```ts
new TimelineChart('#chart', { datasets, xLabelBackground: true });        // light gray
new TimelineChart('#chart', { datasets, xLabelBackground: '#f1f5f9' });   // custom color
```
