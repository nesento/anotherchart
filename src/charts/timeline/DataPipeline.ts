import type { ChartDataset } from 'chart.js';
import type { Dataset } from './types';
import { toEpochMs } from '../../shared/time';
import { colorAt } from '../../shared/color';
import { buildScales, type ScaleResult } from './ScaleManager';

export interface PipelineResult {
  datasets: ChartDataset[];
  scales: ScaleResult;
}

/**
 * Phase 1 ingestion: normalize timestamps to epoch ms, assign colors and
 * Y-axes (via ScaleManager), and emit Chart.js-ready datasets.
 *
 * Output points are `{x: epochMs, y: value}`, so the chart runs with
 * `parsing: false` for speed on large series.
 */
export function buildChartData(datasets: Dataset[]): PipelineResult {
  const scales = buildScales(datasets);

  const chartDatasets: ChartDataset[] = datasets.map((ds, i) => {
    const color = ds.color ?? colorAt(i);
    const points = ds.data.map((p) => ({ x: toEpochMs(p.timestamp), y: p.value }));

    const chartDataset = {
      type: ds.type,
      label: ds.label ?? ds.id,
      data: points as unknown as ChartDataset['data'],
      borderColor: color,
      backgroundColor: color,
      yAxisID: scales.axisFor.get(ds.id),
    } as ChartDataset;
    // Original id, so the marker plugin can map annotations -> this series.
    (chartDataset as unknown as { _acId: string })._acId = ds.id;
    return chartDataset;
  });

  return { datasets: chartDatasets, scales };
}

/** Full time domain (epoch ms) spanning every point across all series. */
export function computeTimeDomain(datasets: Dataset[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const ds of datasets) {
    for (const p of ds.data) {
      const t = toEpochMs(p.timestamp);
      if (t < min) min = t;
      if (t > max) max = t;
    }
  }
  if (!Number.isFinite(min)) return { min: 0, max: 1 };
  return { min, max: max > min ? max : min + 1 };
}
