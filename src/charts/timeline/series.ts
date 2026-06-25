import type { Dataset, SeriesType } from './types';
import { toEpochMs } from '../../shared/time';
import { colorAt } from '../../shared/color';

export interface XYPoint {
  x: number;
  y: number;
}

/**
 * A dataset with its timestamps parsed to epoch ms **once** and its color
 * resolved (palette fallback applied). The whole render pipeline — scales,
 * Chart.js datasets, time domain, and the navigator silhouette — consumes this
 * shared shape, so the data is never re-parsed per consumer.
 */
export interface NormalizedSeries {
  id: string;
  type: SeriesType;
  label: string;
  color: string;
  yAxisGroup?: string;
  points: XYPoint[];

  // Styling passthrough (applied by seriesStyle.ts).
  tension?: number;
  cubicInterpolationMode?: 'default' | 'monotone';
  stepped?: boolean | 'before' | 'after' | 'middle';
  fill?: boolean | 'gradient';
  fillOpacity?: number;
  lineWidth?: number;
  borderDash?: number[];
  pointStyle?: Dataset['pointStyle'];
  pointRadius?: number;
  highlightLastPoint?: boolean;
}

/** Parse + resolve each dataset once. Color index matches dataset order. */
export function normalizeSeries(datasets: Dataset[]): NormalizedSeries[] {
  return datasets.map((ds, i) => ({
    id: ds.id,
    type: ds.type,
    label: ds.label ?? ds.id,
    color: ds.color ?? colorAt(i),
    yAxisGroup: ds.yAxisGroup,
    points: ds.data.map((p) => ({ x: toEpochMs(p.timestamp), y: p.value })),
    tension: ds.tension,
    cubicInterpolationMode: ds.cubicInterpolationMode,
    stepped: ds.stepped,
    fill: ds.fill,
    fillOpacity: ds.fillOpacity,
    lineWidth: ds.lineWidth,
    borderDash: ds.borderDash,
    pointStyle: ds.pointStyle,
    pointRadius: ds.pointRadius,
    highlightLastPoint: ds.highlightLastPoint,
  }));
}

/** Full time domain (epoch ms) spanning every point across all series. */
export function computeTimeDomain(series: NormalizedSeries[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const s of series) {
    for (const p of s.points) {
      if (p.x < min) min = p.x;
      if (p.x > max) max = p.x;
    }
  }
  if (!Number.isFinite(min)) return { min: 0, max: 1 };
  return { min, max: max > min ? max : min + 1 };
}
