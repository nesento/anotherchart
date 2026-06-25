// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { TimelineChart } from '../../../src/charts/timeline/TimelineChart';
import type { Annotation, Dataset } from '../../../src/charts/timeline/types';
import { installCanvasShims } from '../../setup/jsdomCanvas';

beforeAll(() => installCanvasShims());

const datasets: Dataset[] = [
  { id: 'a', type: 'line', label: 'A', data: [
    { timestamp: '2026-01-01', value: 1 },
    { timestamp: '2026-01-02', value: 3 },
    { timestamp: '2026-01-03', value: 2 },
  ] },
  { id: 'b', type: 'bar', label: 'B', color: '#3b82f6', data: [
    { timestamp: '2026-01-01', value: 10 },
    { timestamp: '2026-01-02', value: 8 },
    { timestamp: '2026-01-03', value: 12 },
  ] },
];

const annotations: Annotation[] = [
  { id: 'm1', datasetId: 'a', timestamp: '2026-01-02', label: 'A', color: '#16a34a', title: 't', body: 'b' },
];

function mount(): HTMLElement {
  const el = document.createElement('div');
  el.style.cssText = 'width:600px;height:300px;';
  document.body.appendChild(el);
  return el;
}

describe('TimelineChart (integration, jsdom)', () => {
  it('constructs with toolbar + navigator + annotations and tears down cleanly', () => {
    const el = mount();
    const seen: string[] = [];

    const chart = new TimelineChart(el, {
      datasets,
      annotations,
      navigator: true,
      toolbar: true,
      onMarkerActive: (m) => seen.push(m.id),
    });

    // Main chart canvas + navigator canvas.
    expect(el.querySelectorAll('canvas').length).toBeGreaterThanOrEqual(2);
    // Toolbar rendered buttons (range presets + toggles).
    expect(el.querySelectorAll('button').length).toBeGreaterThan(0);

    chart.destroy();
    expect(el.children.length).toBe(0); // root removed
  });

  it('accepts a string selector and a minimal config', () => {
    const el = mount();
    el.id = 'sel-target';
    const chart = new TimelineChart('#sel-target', { datasets });
    expect(el.querySelector('canvas')).not.toBeNull();
    chart.destroy();
  });

  it('supports data/annotation updates and subrange without throwing', () => {
    const el = mount();
    const chart = new TimelineChart(el, { datasets, navigator: true, toolbar: true });

    chart.setDatasets([
      { id: 'c', type: 'line', data: [
        { timestamp: '2026-02-01', value: 5 },
        { timestamp: '2026-02-05', value: 7 },
      ] },
    ]);
    chart.setAnnotations([]);
    chart.setAnnotationsVisible(false);
    chart.setSubrange('2026-02-01', '2026-02-05');
    chart.resetSubrange();
    chart.setNavigatorVisible(false);

    expect(chart.getDatasets()).toHaveLength(1);
    chart.destroy();
  });

  it('throws on an unknown container selector', () => {
    expect(() => new TimelineChart('#does-not-exist', { datasets })).toThrow();
  });
});
