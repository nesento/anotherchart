# Getting started

AnotherChart is a TypeScript charting library built on [Chart.js](https://www.chartjs.org/)
v4. Its first chart type, **`TimelineChart`**, draws multi-series time-series
data (mixed lines and bars) with automatic dual Y-axes, a range navigator, and
pinned annotations.

## Install

```bash
npm install anotherchart chart.js
```

- **`chart.js` is a peer dependency** — you install it and control its version
  (any `^4`).
- The date adapter (`chartjs-adapter-date-fns`) is bundled, so you do **not**
  need to install or register one.

## Your first chart

```ts
import { TimelineChart } from 'anotherchart';

const chart = new TimelineChart('#chart', {
  datasets: [
    {
      id: 'sales',
      type: 'line',
      label: 'Sales ($)',
      data: [
        { timestamp: '2026-01-01', value: 4200 },
        { timestamp: '2026-01-02', value: 5100 },
        { timestamp: '2026-01-03', value: 4800 },
      ],
    },
  ],
});
```

```html
<!-- The container MUST have a height — the chart fills it. -->
<div id="chart" style="position: relative; width: 100%; height: 400px;"></div>
```

> ⚠️ **The container needs an explicit height.** The chart is responsive and
> fills its container; a height-less container renders a zero-height chart.

## A fuller example

```ts
const chart = new TimelineChart('#chart', {
  datasets: [
    { id: 'sales', type: 'line', label: 'Sales ($)', color: '#dc2626',
      data: sales, fill: 'gradient', tension: 0.3, highlightLastPoint: true },
    { id: 'traffic', type: 'bar', label: 'Traffic', color: '#3b82f6', data: traffic },
  ],
  annotations: [
    { id: 'a1', datasetId: 'sales', timestamp: '2026-01-20', label: 'A',
      title: 'Deploy v2', body: 'Checkout rewrite shipped.' },
  ],
  navigator: true,   // range selector strip
  toolbar: true,     // range presets + on/off toggles
  onMarkerActive: (m) => console.log('flag clicked:', m.title),
});
```

## Cleaning up

Always call `destroy()` when you remove the chart (e.g. on component unmount) —
it tears down the canvas, listeners, and DOM the chart created.

```ts
chart.destroy();
```

## Using it with a framework

The core is framework-agnostic. Wrap it in your framework's lifecycle.

**React**

```tsx
import { useEffect, useRef } from 'react';
import { TimelineChart, type TimelineConfig } from 'anotherchart';

export function Timeline({ config }: { config: TimelineConfig }) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<TimelineChart | null>(null);

  useEffect(() => {
    chart.current = new TimelineChart(host.current!, config);
    return () => chart.current?.destroy();
  }, []); // create once

  useEffect(() => {
    chart.current?.setDatasets(config.datasets ?? []);
  }, [config.datasets]); // update on data change

  return <div ref={host} style={{ width: '100%', height: 400 }} />;
}
```

**Vue 3**

```vue
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { TimelineChart } from 'anotherchart';

const host = ref<HTMLDivElement>();
let chart: TimelineChart | null = null;

onMounted(() => { chart = new TimelineChart(host.value!, { datasets }); });
onBeforeUnmount(() => chart?.destroy());
</script>

<template>
  <div ref="host" style="position: relative; height: 400px;"></div>
</template>
```

## Live examples

The repo ships a runnable examples gallery (live chart + **Code** + **Data**
tabs for each). Run the dev server and open it:

```bash
npm install
npm run dev
# then open http://localhost:5173/examples/
```

Covers: three line series, an interactive styling playground, many-points + range
selector, bar + line, and annotations.

## Next

- [Series: data, axes & styling](series.md)
- [Annotations](annotations.md)
- [Navigator & toolbar](controls.md)
- [API reference](api-reference.md)
- [Recipes](recipes.md)
