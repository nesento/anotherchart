import { describe, it, expect } from 'vitest';
import { buildChartData } from '../../../src/charts/timeline/DataPipeline';
import { normalizeSeries } from '../../../src/charts/timeline/series';
import type { Dataset } from '../../../src/charts/timeline/types';

const ds = (id: string, type: 'line' | 'bar', points: Array<[string | number, number]>): Dataset => ({
  id,
  type,
  data: points.map(([timestamp, value]) => ({ timestamp, value })),
});

const build = (datasets: Dataset[]) => buildChartData(normalizeSeries(datasets));

describe('buildChartData', () => {
  it('tags _acId, resolves the label, and carries parsed points', () => {
    const { datasets } = build([ds('sales', 'line', [['2026-01-01T00:00:00Z', 10]])]);
    const d = datasets[0] as { data: Array<{ x: number; y: number }>; _acId: string; label: string };
    expect(d._acId).toBe('sales');
    expect(d.label).toBe('sales');
    expect(d.data[0]).toEqual({ x: Date.parse('2026-01-01T00:00:00Z'), y: 10 });
  });

  it('assigns separate yAxisIDs for very different magnitudes', () => {
    const { datasets } = build([ds('small', 'line', [[0, 50]]), ds('big', 'bar', [[0, 1_000_000]])]);
    const a = datasets[0] as { yAxisID: string };
    const b = datasets[1] as { yAxisID: string };
    expect(a.yAxisID).not.toBe(b.yAxisID);
  });

  it('preserves the per-dataset type for mixed charts', () => {
    const { datasets } = build([ds('a', 'line', [[0, 1]]), ds('b', 'bar', [[0, 1]])]);
    expect(datasets[0].type).toBe('line');
    expect(datasets[1].type).toBe('bar');
  });
});
