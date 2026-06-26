import { TimelineChart } from '../src/index';
import type { Annotation, AnnotationPayload, Dataset, DataPoint } from '../src/index';
import { DAY, walk } from './data';
import { cap, chartBox, controlBar, makeSelect } from './ui';

export interface ExampleApi {
  /** Replace the text shown in the example's Code tab (for live-updating demos). */
  setCode(code: string): void;
}

export interface Example {
  id: string;
  title: string;
  description: string;
  /** Series shown in the Data tab, keyed by variable name. */
  data: Record<string, DataPoint[]>;
  /** Initial contents of the Code tab. */
  initialCode: string;
  /** Build the live chart into `host` (and any controls/panels). */
  render(host: HTMLElement, api: ExampleApi): void;
}

// 1 — Three line series ------------------------------------------------------

function threeLines(): Example {
  const north = walk({ start: '2026-01-01', days: 60, base: 120, vol: 18, seed: 1 });
  const south = walk({ start: '2026-01-01', days: 60, base: 90, vol: 14, seed: 2 });
  const west = walk({ start: '2026-01-01', days: 60, base: 150, vol: 22, seed: 3 });

  return {
    id: 'three-lines',
    title: '1 · Three line series',
    description:
      'The simplest case — three line series on one time axis. Open the Code and Data tabs to copy the integration.',
    data: { north, south, west },
    initialCode: `import { TimelineChart } from 'anotherchart';

new TimelineChart('#chart', {
  datasets: [
    { id: 'north', type: 'line', label: 'North', data: north },
    { id: 'south', type: 'line', label: 'South', data: south },
    { id: 'west',  type: 'line', label: 'West',  data: west },
  ],
});`,
    render(host) {
      const box = chartBox();
      host.appendChild(box);
      new TimelineChart(box, {
        datasets: [
          { id: 'north', type: 'line', label: 'North', data: north },
          { id: 'south', type: 'line', label: 'South', data: south },
          { id: 'west', type: 'line', label: 'West', data: west },
        ],
      });
    },
  };
}

// 1.2 — Three lines, interactive styling ------------------------------------

function threeLinesStyled(): Example {
  const series: Record<string, DataPoint[]> = {
    north: walk({ start: '2026-01-01', days: 60, base: 120, vol: 18, seed: 4 }),
    south: walk({ start: '2026-01-01', days: 60, base: 90, vol: 14, seed: 5 }),
    west: walk({ start: '2026-01-01', days: 60, base: 150, vol: 22, seed: 6 }),
  };
  const state = { fill: 'none', interp: 'straight', line: 'solid', width: '2' };

  const fillValue = (): boolean | 'gradient' | undefined =>
    state.fill === 'none' ? undefined : state.fill === 'solid' ? true : 'gradient';

  const datasets = (): Dataset[] =>
    Object.entries(series).map(([id, data]) => ({
      id,
      type: 'line',
      label: cap(id),
      data,
      fill: fillValue(),
      tension: state.interp === 'smooth' ? 0.35 : 0,
      borderDash: state.line === 'dotted' ? [2, 3] : undefined,
      lineWidth: Number(state.width),
    }));

  const codeFor = (): string => {
    const fill = state.fill === 'none' ? 'false' : state.fill === 'solid' ? 'true' : "'gradient'";
    const dash = state.line === 'dotted' ? '\n    borderDash: [2, 3],' : '';
    return `new TimelineChart('#chart', {
  datasets: ['north', 'south', 'west'].map((id) => ({
    id, type: 'line', data: series[id],
    fill: ${fill},
    tension: ${state.interp === 'smooth' ? '0.35' : '0'},${dash}
    lineWidth: ${state.width},
  })),
});`;
  };

  return {
    id: 'three-lines-styled',
    title: '1.2 · Three lines — interactive styling',
    description:
      'The same three series, but tweak fill, interpolation, line style and thickness. The Code tab updates live to match.',
    data: series,
    initialCode: codeFor(),
    render(host, api) {
      let chart: TimelineChart;
      const apply = (): void => {
        chart.setDatasets(datasets());
        api.setCode(codeFor());
      };
      host.appendChild(
        controlBar(
          makeSelect('Fill', ['none', 'solid', 'gradient'], state.fill, (v) => {
            state.fill = v;
            apply();
          }),
          makeSelect('Interpolation', ['straight', 'smooth'], state.interp, (v) => {
            state.interp = v;
            apply();
          }),
          makeSelect('Line', ['solid', 'dotted'], state.line, (v) => {
            state.line = v;
            apply();
          }),
          makeSelect('Thickness', ['1', '2', '3', '4'], state.width, (v) => {
            state.width = v;
            apply();
          }),
        ),
      );
      const box = chartBox();
      host.appendChild(box);
      chart = new TimelineChart(box, { datasets: datasets() });
    },
  };
}

// 2 — Two series, many points + range selector ------------------------------

function manyPoints(): Example {
  const days = 5 * 365 + 1; // ~5 years of daily points
  const portfolio = walk({ start: '2021-06-27', days, base: 10_000, vol: 130, seed: 7 });
  const benchmark = walk({ start: '2021-06-27', days, base: 10_000, vol: 90, seed: 8 });

  return {
    id: 'many-points',
    title: '2 · Two series, many points + range selector',
    description: `${days.toLocaleString()} daily points per series — a thick line vs a dotted line, with the navigator and 1M / 3M / 1Y / 5Y / Max range presets.`,
    data: { portfolio, benchmark },
    initialCode: `new TimelineChart('#chart', {
  datasets: [
    { id: 'portfolio', type: 'line', label: 'Portfolio', data: portfolio, lineWidth: 3 },
    { id: 'benchmark', type: 'line', label: 'Benchmark', data: benchmark, borderDash: [2, 3] },
  ],
  navigator: true,
  toolbar: {
    rangePresets: [
      { label: '1M', durationMs: 30 * 86_400_000 },
      { label: '3M', durationMs: 90 * 86_400_000 },
      { label: '1Y', durationMs: 365 * 86_400_000 },
      { label: '5Y', durationMs: 5 * 365 * 86_400_000 },
      { label: 'Max' },
    ],
    annotationsToggle: false,
  },
});`,
    render(host) {
      const box = chartBox();
      host.appendChild(box);
      new TimelineChart(box, {
        datasets: [
          { id: 'portfolio', type: 'line', label: 'Portfolio', data: portfolio, lineWidth: 3 },
          { id: 'benchmark', type: 'line', label: 'Benchmark', data: benchmark, borderDash: [2, 3] },
        ],
        navigator: true,
        toolbar: {
          rangePresets: [
            { label: '1M', durationMs: 30 * DAY },
            { label: '3M', durationMs: 90 * DAY },
            { label: '1Y', durationMs: 365 * DAY },
            { label: '5Y', durationMs: 5 * 365 * DAY },
            { label: 'Max' },
          ],
          annotationsToggle: false,
        },
      });
    },
  };
}

// 3 — Bar + line ------------------------------------------------------------

function barAndLine(): Example {
  const revenue = walk({ start: '2026-01-01', days: 45, base: 8000, vol: 420, seed: 11 });
  const orders = walk({ start: '2026-01-01', days: 45, base: 120, vol: 18, seed: 12 });

  return {
    id: 'bar-and-line',
    title: '3 · Bar + line',
    description:
      'A line and bars on one chart. The two very different scales get separate Y-axes automatically.',
    data: { revenue, orders },
    initialCode: `new TimelineChart('#chart', {
  datasets: [
    { id: 'revenue', type: 'line', label: 'Revenue ($)', data: revenue, color: '#dc2626', fill: 'gradient' },
    { id: 'orders',  type: 'bar',  label: 'Orders',      data: orders,  color: '#3b82f6' },
  ],
  navigator: true,
});`,
    render(host) {
      const box = chartBox();
      host.appendChild(box);
      new TimelineChart(box, {
        datasets: [
          { id: 'revenue', type: 'line', label: 'Revenue ($)', data: revenue, color: '#dc2626', fill: 'gradient' },
          { id: 'orders', type: 'bar', label: 'Orders', data: orders, color: '#3b82f6' },
        ],
        navigator: true,
      });
    },
  };
}

// 4 — Comments (annotations) ------------------------------------------------

function withComments(): Example {
  const users = walk({ start: '2026-01-01', days: 90, base: 5000, vol: 150, seed: 21 });
  const annotations: Annotation[] = [
    { id: 'a', datasetId: 'users', timestamp: '2026-01-10', label: 'A', color: '#16a34a', title: 'Launch', body: 'Public launch on Product Hunt.' },
    { id: 'b', datasetId: 'users', timestamp: '2026-02-02', label: 'B', color: '#d97706', title: 'Free tier', body: 'Introduced a free plan; signups jumped.' },
    { id: 'c', datasetId: 'users', timestamp: '2026-03-01', label: 'C', color: '#dc2626', title: 'Incident', body: '4-hour outage; brief churn spike.' },
    { id: 'd', datasetId: 'users', timestamp: '2026-03-01', label: 'D', color: '#2563eb', title: 'Hotfix', body: 'Root-caused and patched — note A/B stack on the same day.' },
  ];

  return {
    id: 'comments',
    title: '4 · Comments (annotations)',
    description:
      'Lettered flags pinned to the line. Hover or click one — the library hands you the data via onMarkerActive and YOU render the comment (here, the panel below).',
    data: { users },
    initialCode: `new TimelineChart('#chart', {
  datasets: [{ id: 'users', type: 'line', label: 'Active users', data: users, fill: 'gradient' }],
  annotations: [
    { id: 'a', datasetId: 'users', timestamp: '2026-01-10', label: 'A', color: '#16a34a',
      title: 'Launch', body: 'Public launch on Product Hunt.' },
    // ...
  ],
  toolbar: { annotationsToggle: { onText: 'Hide comments', offText: 'Show comments' } },
  onMarkerActive: (m) => {
    panel.innerHTML = \`<strong>\${m.label} · \${m.title}</strong><p>\${m.body}</p>\`;
  },
});`,
    render(host) {
      const box = chartBox();
      host.appendChild(box);

      const panel = document.createElement('div');
      panel.className = 'marker-panel';
      panel.textContent = 'Hover or click a flag to see its comment here.';
      host.appendChild(panel);

      const show = (m: AnnotationPayload): void => {
        panel.innerHTML = `<strong>${m.label} · ${m.title ?? ''}</strong><p>${m.body ?? ''}</p>`;
      };

      new TimelineChart(box, {
        datasets: [{ id: 'users', type: 'line', label: 'Active users', data: users, fill: 'gradient' }],
        annotations,
        toolbar: { annotationsToggle: { onText: 'Hide comments', offText: 'Show comments' } },
        onMarkerActive: show,
      });
    },
  };
}

export const examples: Example[] = [
  threeLines(),
  threeLinesStyled(),
  manyPoints(),
  barAndLine(),
  withComments(),
];
