import type { ChartDataset, PointStyle, ScriptableContext } from 'chart.js';
import type { Dataset, SeriesType } from './types';
import { toEpochMs } from '../../shared/time';
import { colorAt, hexToRgba } from '../../shared/color';
import { buildScales, type ScaleResult } from './ScaleManager';

export interface PipelineResult {
  datasets: ChartDataset[];
  scales: ScaleResult;
}

type XYPoint = { x: number; y: number };
type ScriptableNumber = (ctx: ScriptableContext<'line'>) => number;
type ScriptableColor = (ctx: ScriptableContext<'line'>) => CanvasGradient | string;

/**
 * The exact set of Chart.js dataset fields we populate, fully typed so every
 * assignment in {@link buildDataset} is checked. `_acId` is our own tag, so the
 * object isn't a Chart.js `ChartDataset` until the single, documented cast at
 * the boundary (Chart.js's dataset type is a union keyed on `type`, which a
 * mixed line/bar builder can't satisfy structurally).
 */
interface BuiltDataset {
  type: SeriesType;
  label: string;
  data: XYPoint[];
  borderColor: string;
  backgroundColor: string | ScriptableColor;
  yAxisID: string | undefined;
  /** Original dataset id, so the marker plugin can map annotations -> series. */
  _acId: string;
  tension?: number;
  cubicInterpolationMode?: 'default' | 'monotone';
  stepped?: boolean | 'before' | 'after' | 'middle';
  fill?: 'origin' | false;
  borderWidth?: number;
  borderDash?: number[];
  pointStyle?: PointStyle;
  pointRadius?: number | ScriptableNumber;
  pointHoverRadius?: number | ScriptableNumber;
  pointBackgroundColor?: string;
  pointBorderColor?: string;
  pointBorderWidth?: number;
}

/**
 * Phase 1 ingestion: normalize timestamps to epoch ms, assign colors, Y-axes
 * (via ScaleManager), and per-series styling (interpolation, fill, markers).
 *
 * Output points are `{x: epochMs, y: value}`, so the chart runs with
 * `parsing: false` for speed on large series.
 */
export function buildChartData(datasets: Dataset[]): PipelineResult {
  const scales = buildScales(datasets);
  const chartDatasets = datasets.map((ds, i) => buildDataset(ds, i, scales.axisFor.get(ds.id)));
  return { datasets: chartDatasets, scales };
}

function buildDataset(ds: Dataset, index: number, yAxisID: string | undefined): ChartDataset {
  const color = ds.color ?? colorAt(index);
  const points: XYPoint[] = ds.data.map((p) => ({ x: toEpochMs(p.timestamp), y: p.value }));
  const isLine = ds.type === 'line';

  const cd: BuiltDataset = {
    type: ds.type,
    label: ds.label ?? ds.id,
    data: points,
    borderColor: color,
    backgroundColor: color,
    yAxisID,
    _acId: ds.id,
  };

  // B: interpolation (line only)
  if (isLine) {
    if (ds.tension != null) cd.tension = ds.tension;
    if (ds.cubicInterpolationMode) cd.cubicInterpolationMode = ds.cubicInterpolationMode;
    if (ds.stepped != null) cd.stepped = ds.stepped;
  }

  // C: area fill (line only)
  if (isLine && ds.fill) {
    const opacity = ds.fillOpacity ?? 0.25;
    cd.fill = 'origin';
    cd.backgroundColor = ds.fill === 'gradient' ? areaGradient(color, opacity) : hexToRgba(color, opacity);
  } else if (isLine) {
    cd.fill = false;
  }

  // D: line style
  if (ds.lineWidth != null) cd.borderWidth = ds.lineWidth;
  if (ds.borderDash) cd.borderDash = ds.borderDash;

  // D: point style
  if (ds.pointStyle) cd.pointStyle = ds.pointStyle;
  if (ds.highlightLastPoint) {
    const last = points.length - 1;
    const radius = ds.pointRadius ?? 4;
    const atLast: ScriptableNumber = (ctx) => (ctx.dataIndex === last ? radius : 0);
    cd.pointRadius = atLast;
    cd.pointHoverRadius = atLast;
    cd.pointBackgroundColor = color;
    cd.pointBorderColor = '#fff';
    cd.pointBorderWidth = 1.5;
  } else if (ds.pointRadius != null) {
    cd.pointRadius = ds.pointRadius;
  } else if (isLine) {
    cd.pointRadius = 0; // clean lines by default; markers are opt-in
  }

  // Single boundary cast: our tagged shape -> Chart.js's `type`-keyed union.
  return cd as unknown as ChartDataset;
}

/** Vertical gradient from the series color (top) fading to transparent (bottom). */
function areaGradient(color: string, opacity: number) {
  return (ctx: ScriptableContext<'line'>): CanvasGradient | string => {
    const area = ctx.chart.chartArea;
    if (!area) return hexToRgba(color, opacity); // not laid out yet
    const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, hexToRgba(color, opacity));
    g.addColorStop(1, hexToRgba(color, 0));
    return g;
  };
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
