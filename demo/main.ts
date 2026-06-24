import { TimelineChart, type Dataset, type Annotation, type AnnotationPayload } from '../src/index';

const DAY = 24 * 60 * 60 * 1000;

function series(start: string, days: number, base: number, jitter: number): Dataset['data'] {
  const t0 = Date.parse(start);
  return Array.from({ length: days }, (_, i) => ({
    timestamp: t0 + i * DAY,
    value: Math.round(base + Math.sin(i / 3) * jitter + (i % 5) * (jitter / 10)),
  }));
}

interface Preset {
  datasets: Dataset[];
  annotations: Annotation[];
}

// Preset 1: combo chart — a line + a bar with ~100x different magnitudes,
// so the two auto-allocated Y-axes are exercised. H and I share Jan 20 -> stack.
const mixed: Preset = {
  datasets: [
    {
      id: 'sales',
      type: 'line',
      label: 'Total sales ($)',
      color: '#dc2626',
      data: series('2026-01-01', 30, 5000, 1200),
      tension: 0.35, // smooth
      fill: 'gradient', // shaded area fading down
      highlightLastPoint: true, // dot at the latest value
    },
    { id: 'traffic', type: 'bar', label: 'Web traffic (clicks)', color: '#3b82f6', data: series('2026-01-01', 30, 80, 40) },
  ],
  annotations: [
    { id: 'm-a', datasetId: 'sales', timestamp: '2026-01-05', label: 'A', color: '#16a34a', title: 'Campaign launch', body: 'Spring promo went live across all channels.' },
    { id: 'm-b', datasetId: 'sales', timestamp: '2026-01-12', label: 'B', color: '#d97706', title: 'Price change', body: 'Introduced tiered pricing.' },
    { id: 'm-h', datasetId: 'sales', timestamp: '2026-01-20', label: 'H', color: '#dc2626', title: 'Deploy v2.1', body: 'Checkout rewrite shipped.' },
    { id: 'm-i', datasetId: 'sales', timestamp: '2026-01-20', label: 'I', color: '#2563eb', title: 'Incident', body: 'Brief payment outage, resolved in 14 min.' },
    { id: 'm-c', datasetId: 'traffic', timestamp: '2026-01-26', label: 'C', color: '#7c3aed', title: 'Press mention', body: 'Featured in a major newsletter; traffic spiked.' },
  ],
};

// Preset 2: two lines on a shared axis (similar magnitudes).
const twoLines: Preset = {
  datasets: [
    // Normal thin solid line.
    { id: 'temperature', type: 'line', label: 'Temperature (°C)', data: series('2026-01-01', 30, 18, 8), tension: 0.3, lineWidth: 2 },
    // Combined in the same chart: thicker dotted line + gradient fill.
    { id: 'humidity', type: 'line', label: 'Humidity (%)', data: series('2026-01-01', 30, 60, 25), tension: 0.3, fill: 'gradient', lineWidth: 3, borderDash: [2, 3] },
  ],
  annotations: [
    { id: 'l-a', datasetId: 'temperature', timestamp: '2026-01-08', label: 'A', title: 'Cold front', body: 'Temperature dropped sharply overnight.' },
    { id: 'l-b', datasetId: 'temperature', timestamp: '2026-01-22', label: 'B', title: 'Heat wave', body: 'Record highs for the month.' },
  ],
};

// The decoupled HTML payload sink (extra.md): the library hands us data; we render.
function showMarker(m: AnnotationPayload): void {
  const panel = document.querySelector('#panel');
  if (panel) {
    panel.innerHTML = `<strong>${m.label} · ${m.title ?? ''}</strong><p>${m.body ?? ''}</p>`;
  }
}

const chart = new TimelineChart('#chart', {
  ...mixed,
  navigator: true,
  onMarkerActive: showMarker,
  xLabelBackground: '#f1f5f9', // band behind the x-axis date labels
  // Built-in toolbar: intelligent range presets + custom-text toggles.
  toolbar: {
    annotationsToggle: { onText: 'Hide comments', offText: 'Show comments' },
    navigatorToggle: { label: 'Range selector' },
  },
});

function applyPreset(preset: Preset): void {
  chart.setDatasets(preset.datasets).setAnnotations(preset.annotations).resetSubrange();
}

// App-level dataset switcher (not part of the library).
document.querySelector('#preset-mixed')?.addEventListener('click', () => applyPreset(mixed));
document.querySelector('#preset-lines')?.addEventListener('click', () => applyPreset(twoLines));

// Expose for quick console poking during development.
(window as unknown as { chart: TimelineChart }).chart = chart;
