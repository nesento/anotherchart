import { describe, it, expect } from 'vitest';
import { normalizeSeries, computeTimeDomain } from '../../../src/charts/timeline/series';
import type { Dataset } from '../../../src/charts/timeline/types';

const ds = (id: string, points: Array<[string | number, number]>, extra: Partial<Dataset> = {}): Dataset => ({
  id,
  type: 'line',
  data: points.map(([timestamp, value]) => ({ timestamp, value })),
  ...extra,
});

describe('normalizeSeries', () => {
  it('parses timestamps to epoch ms once and defaults the label to the id', () => {
    const [s] = normalizeSeries([ds('a', [['2026-01-01T00:00:00Z', 5]])]);
    expect(s.points[0]).toEqual({ x: Date.parse('2026-01-01T00:00:00Z'), y: 5 });
    expect(s.label).toBe('a');
  });

  it('resolves a palette color but keeps an explicit one', () => {
    const [auto, explicit] = normalizeSeries([ds('a', [[0, 1]]), ds('b', [[0, 1]], { color: '#abcdef' })]);
    expect(typeof auto.color).toBe('string');
    expect(explicit.color).toBe('#abcdef');
  });

  it('passes styling fields through', () => {
    const [s] = normalizeSeries([ds('a', [[0, 1]], { tension: 0.4, fill: 'gradient', highlightLastPoint: true })]);
    expect(s.tension).toBe(0.4);
    expect(s.fill).toBe('gradient');
    expect(s.highlightLastPoint).toBe(true);
  });
});

describe('computeTimeDomain', () => {
  const norm = (datasets: Dataset[]) => computeTimeDomain(normalizeSeries(datasets));

  it('spans the min/max across all series', () => {
    expect(norm([ds('a', [[100, 1], [500, 2]]), ds('b', [[50, 1], [300, 2]])])).toEqual({ min: 50, max: 500 });
  });

  it('returns a safe default for empty data', () => {
    expect(computeTimeDomain([])).toEqual({ min: 0, max: 1 });
  });

  it('widens a single-point domain so it is non-zero', () => {
    expect(norm([ds('a', [[100, 1]])])).toEqual({ min: 100, max: 101 });
  });
});
