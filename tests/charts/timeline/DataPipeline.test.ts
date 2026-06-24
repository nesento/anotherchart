import { describe, it, expect } from 'vitest';
import { buildChartData, computeTimeDomain } from '../../../src/charts/timeline/DataPipeline';
import type { Dataset } from '../../../src/charts/timeline/types';

const ds = (id: string, type: 'line' | 'bar', points: Array<[string | number, number]>, yAxisGroup?: string): Dataset => ({
  id,
  type,
  yAxisGroup,
  data: points.map(([timestamp, value]) => ({ timestamp, value })),
});

describe('buildChartData', () => {
  it('normalizes timestamps to {x: epochMs, y: value} and tags _acId', () => {
    const { datasets } = buildChartData([ds('sales', 'line', [['2026-01-01T00:00:00Z', 10]])]);
    const d = datasets[0] as { data: Array<{ x: number; y: number }>; _acId: string; label: string };
    expect(d._acId).toBe('sales');
    expect(d.label).toBe('sales');
    expect(d.data[0]).toEqual({ x: Date.parse('2026-01-01T00:00:00Z'), y: 10 });
  });

  it('assigns separate yAxisIDs for very different magnitudes', () => {
    const { datasets } = buildChartData([
      ds('small', 'line', [[0, 50]]),
      ds('big', 'bar', [[0, 1_000_000]]),
    ]);
    const a = datasets[0] as { yAxisID: string };
    const b = datasets[1] as { yAxisID: string };
    expect(a.yAxisID).not.toBe(b.yAxisID);
  });

  it('preserves the per-dataset type for mixed charts', () => {
    const { datasets } = buildChartData([ds('a', 'line', [[0, 1]]), ds('b', 'bar', [[0, 1]])]);
    expect(datasets[0].type).toBe('line');
    expect(datasets[1].type).toBe('bar');
  });
});

describe('computeTimeDomain', () => {
  it('spans the min/max across all series', () => {
    expect(computeTimeDomain([ds('a', 'line', [[100, 1], [500, 2]]), ds('b', 'bar', [[50, 1], [300, 2]])]))
      .toEqual({ min: 50, max: 500 });
  });

  it('returns a safe default for empty data', () => {
    expect(computeTimeDomain([])).toEqual({ min: 0, max: 1 });
  });

  it('widens a single-point domain so it is non-zero', () => {
    expect(computeTimeDomain([ds('a', 'line', [[100, 1]])])).toEqual({ min: 100, max: 101 });
  });
});
