# Recipes

Practical, copy-pasteable patterns. All assume a height-bearing container:

```html
<div id="chart" style="position: relative; width: 100%; height: 420px;"></div>
```

## A Google-Finance-style price chart

A single smoothed, gradient-filled line with an end dot, a navigator, and range
presets:

```ts
new TimelineChart('#chart', {
  datasets: [
    {
      id: 'price', type: 'line', label: 'AAPL',
      color: '#dc2626',
      data: prices,                 // [{ timestamp, value }, ...]
      tension: 0.3,
      fill: 'gradient',
      highlightLastPoint: true,
      pointRadius: 0,
    },
  ],
  navigator: true,
  toolbar: {
    rangePresets: [
      { label: '1W', durationMs: 7 * 86_400_000 },
      { label: '1M', durationMs: 30 * 86_400_000 },
      { label: '3M', durationMs: 90 * 86_400_000 },
      { label: '1Y', durationMs: 365 * 86_400_000 },
      { label: 'Max' },
    ],
    annotationsToggle: false,   // no comments on a price chart
  },
});
```

## Correlating two metrics with different scales

Let the auto multi-Y-axis place them on separate axes:

```ts
new TimelineChart('#chart', {
  datasets: [
    { id: 'revenue', type: 'line', label: 'Revenue ($)', data: revenue }, // ~10,000s
    { id: 'signups', type: 'bar',  label: 'Signups',      data: signups }, // ~10s
  ],
  navigator: true,
});
```

## Server metrics with deployment markers

```ts
const chart = new TimelineChart('#chart', {
  datasets: [
    { id: 'p95', type: 'line', label: 'p95 latency (ms)', data: latency, fill: 'gradient' },
  ],
  annotations: deploys.map((d, i) => ({
    id: d.sha,
    datasetId: 'p95',
    timestamp: d.at,
    label: String.fromCharCode(65 + i), // A, B, C...
    color: '#2563eb',
    title: `Deploy ${d.sha.slice(0, 7)}`,
    body: d.message,
  })),
  toolbar: true,
  onMarkerActive: (m) => showDeployPanel(m.title, m.body),
});
```

## Live / streaming updates

Push new points by replacing the series (cheap; the chart diffs internally):

```ts
function pushPoint(value: number) {
  const series = chart.getDatasets();
  series[0].data.push({ timestamp: Date.now(), value });
  // keep a rolling window
  if (series[0].data.length > 500) series[0].data.shift();
  chart.setDatasets(series);
}

setInterval(() => pushPoint(readSensor()), 1000);
```

## Start zoomed, then let the user pan

```ts
new TimelineChart('#chart', {
  datasets,
  navigator: { initialRange: ['2026-06-01', '2026-06-30'] },
});
```

## Custom comment popover positioned at the flag

```ts
new TimelineChart('#chart', {
  datasets,
  annotations,
  onMarkerActive: (m) => {
    const pop = document.querySelector<HTMLElement>('#popover')!;
    pop.style.left = `${m.anchor.x}px`;
    pop.style.top = `${m.anchor.y}px`;
    pop.innerHTML = `<strong>${m.title}</strong><p>${m.body ?? ''}</p>`;
    pop.hidden = false;
  },
});
```

## Tear-down in a SPA

```ts
// when navigating away / unmounting
chart.destroy();
```
