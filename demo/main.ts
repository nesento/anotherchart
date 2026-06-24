import { TimelineChart, type Dataset, type Annotation, type AnnotationPayload } from '../src/index';

// Two datasets with very different magnitudes (sales vs. traffic) on one timeline,
// mixing a line and a bar — exercises the scaffold end-to-end.
function series(start: string, days: number, base: number, jitter: number): Dataset['data'] {
  const day = 24 * 60 * 60 * 1000;
  const t0 = Date.parse(start);
  return Array.from({ length: days }, (_, i) => ({
    timestamp: t0 + i * day,
    value: Math.round(base + Math.sin(i / 3) * jitter + (i % 5) * (jitter / 10)),
  }));
}

// Magnitudes differ by ~100x (5,000 vs 80) -> ScaleManager auto-allocates two
// Y-axes (left/right) so both series read clearly on one timeline.
const datasets: Dataset[] = [
  { id: 'sales', type: 'line', label: 'Total sales ($)', data: series('2026-01-01', 30, 5000, 1200) },
  { id: 'traffic', type: 'bar', label: 'Web traffic (clicks)', data: series('2026-01-01', 30, 80, 40) },
];

// Annotations: lettered flags anchored to a series at given timestamps.
// H and I share a day -> they auto-stack (anti-collision).
const annotations: Annotation[] = [
  { id: 'm-a', datasetId: 'sales', timestamp: '2026-01-05', label: 'A', title: 'Campaign launch', body: 'Spring promo went live across all channels.' },
  { id: 'm-b', datasetId: 'sales', timestamp: '2026-01-12', label: 'B', title: 'Price change', body: 'Introduced tiered pricing.' },
  { id: 'm-h', datasetId: 'sales', timestamp: '2026-01-20', label: 'H', title: 'Deploy v2.1', body: 'Checkout rewrite shipped.' },
  { id: 'm-i', datasetId: 'sales', timestamp: '2026-01-20', label: 'I', title: 'Incident', body: 'Brief payment outage, resolved in 14 min.' },
  { id: 'm-c', datasetId: 'traffic', timestamp: '2026-01-26', label: 'C', title: 'Press mention', body: 'Featured in a major newsletter; traffic spiked.' },
];

// The decoupled HTML payload sink (extra.md): the library hands us data; we render.
function showMarker(m: AnnotationPayload): void {
  const panel = document.querySelector('#panel');
  if (panel) {
    panel.innerHTML = `<strong>${m.label} · ${m.title ?? ''}</strong><p>${m.body ?? ''}</p>`;
  }
}

const chart = new TimelineChart('#chart', {
  datasets,
  annotations,
  navigator: true,
  onMarkerActive: showMarker,
});

// Wire the demo "Reset zoom" button to the public API.
document.querySelector('#reset')?.addEventListener('click', () => chart.resetSubrange());

// Expose for quick console poking during development.
(window as unknown as { chart: TimelineChart }).chart = chart;
