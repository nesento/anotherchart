import type { Dataset } from './types';

/**
 * Decides how series map onto Y-axes so datasets with very different magnitudes
 * (e.g. 0–100 vs 0–1,000,000) overlay cleanly — FR-1.3.
 *
 * Rules (deterministic, pure):
 *  1. Series sharing an explicit `yAxisGroup` share one axis.
 *  2. Ungrouped series are bucketed by order of magnitude (floor(log10(maxAbs)))
 *     so similar-scale series share an axis and dissimilar ones get their own.
 *  3. Axes alternate left/right in creation order; only the first axis draws
 *     gridlines, to avoid a cluttered plot area.
 */

export interface YScaleConfig {
  type: 'linear';
  position: 'left' | 'right';
  grid: { drawOnChartArea: boolean };
}

export interface ScaleResult {
  /** datasetId -> Chart.js yAxisID */
  axisFor: Map<string, string>;
  /** Chart.js Y-scale options keyed by axis id */
  yScales: Record<string, YScaleConfig>;
}

function maxAbs(ds: Dataset): number {
  let max = 0;
  for (const point of ds.data) {
    const abs = Math.abs(point.value);
    if (abs > max) max = abs;
  }
  return max;
}

function axisIdFor(ds: Dataset): string {
  if (ds.yAxisGroup) return `y-group-${ds.yAxisGroup}`;
  const max = maxAbs(ds);
  const bucket = max <= 0 ? 0 : Math.floor(Math.log10(max));
  return `y-mag-${bucket}`;
}

export function buildScales(datasets: Dataset[]): ScaleResult {
  const axisFor = new Map<string, string>();
  const order: string[] = []; // axis ids in first-seen order

  for (const ds of datasets) {
    const id = axisIdFor(ds);
    axisFor.set(ds.id, id);
    if (!order.includes(id)) order.push(id);
  }

  const yScales: Record<string, YScaleConfig> = {};
  order.forEach((id, i) => {
    yScales[id] = {
      type: 'linear',
      position: i % 2 === 0 ? 'left' : 'right',
      grid: { drawOnChartArea: i === 0 },
    };
  });

  return { axisFor, yScales };
}
