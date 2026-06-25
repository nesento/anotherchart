import type { ChartDataset } from 'chart.js';
import type { NormalizedSeries } from './series';
import { buildScales, type ScaleResult } from './ScaleManager';
import { toChartDataset } from './seriesStyle';

export interface PipelineResult {
  datasets: ChartDataset[];
  scales: ScaleResult;
}

/**
 * Turn normalized series into Chart.js-ready datasets: allocate Y-axes
 * (ScaleManager) and apply per-series styling (seriesStyle). Data parsing and
 * the time domain live in series.ts; this module only assembles for Chart.js.
 */
export function buildChartData(series: NormalizedSeries[]): PipelineResult {
  const scales = buildScales(series);
  const datasets = series.map((s) => toChartDataset(s, scales.axisFor.get(s.id)));
  return { datasets, scales };
}
