import type { ChartDataset, PointStyle, ScriptableContext } from 'chart.js';
import type { NormalizedSeries, XYPoint } from './series';
import { hexToRgba } from '../../shared/color';

type ScriptableNumber = (ctx: ScriptableContext<'line'>) => number;
type ScriptableColor = (ctx: ScriptableContext<'line'>) => CanvasGradient | string;

/**
 * The exact set of Chart.js dataset fields we populate, fully typed so every
 * assignment below is checked. `_acId` is our own tag, so the object isn't a
 * Chart.js `ChartDataset` until the single, documented cast at the boundary
 * (Chart.js's dataset type is a union keyed on `type`, which a mixed line/bar
 * builder can't satisfy structurally).
 */
interface BuiltDataset {
  type: NormalizedSeries['type'];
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

/** Map a normalized series to a styled Chart.js dataset (interpolation, fill, markers). */
export function toChartDataset(s: NormalizedSeries, yAxisID: string | undefined): ChartDataset {
  const color = s.color;
  const points = s.points;
  const isLine = s.type === 'line';

  const cd: BuiltDataset = {
    type: s.type,
    label: s.label,
    data: points,
    borderColor: color,
    backgroundColor: color,
    yAxisID,
    _acId: s.id,
  };

  // Interpolation (line only)
  if (isLine) {
    if (s.tension != null) cd.tension = s.tension;
    if (s.cubicInterpolationMode) cd.cubicInterpolationMode = s.cubicInterpolationMode;
    if (s.stepped != null) cd.stepped = s.stepped;
  }

  // Area fill (line only)
  if (isLine && s.fill) {
    const opacity = s.fillOpacity ?? 0.25;
    cd.fill = 'origin';
    cd.backgroundColor = s.fill === 'gradient' ? areaGradient(color, opacity) : hexToRgba(color, opacity);
  } else if (isLine) {
    cd.fill = false;
  }

  // Line style
  if (s.lineWidth != null) cd.borderWidth = s.lineWidth;
  if (s.borderDash) cd.borderDash = s.borderDash;

  // Point style
  if (s.pointStyle) cd.pointStyle = s.pointStyle;
  if (s.highlightLastPoint) {
    const last = points.length - 1;
    const radius = s.pointRadius ?? 4;
    const atLast: ScriptableNumber = (ctx) => (ctx.dataIndex === last ? radius : 0);
    cd.pointRadius = atLast;
    cd.pointHoverRadius = atLast;
    cd.pointBackgroundColor = color;
    cd.pointBorderColor = '#fff';
    cd.pointBorderWidth = 1.5;
  } else if (s.pointRadius != null) {
    cd.pointRadius = s.pointRadius;
  } else if (isLine) {
    cd.pointRadius = 0; // clean lines by default; markers are opt-in
  }

  // Single boundary cast: our tagged shape -> Chart.js's `type`-keyed union.
  return cd as unknown as ChartDataset;
}

/** Vertical gradient from the series color (top) fading to transparent (bottom). */
function areaGradient(color: string, opacity: number): ScriptableColor {
  return (ctx) => {
    const area = ctx.chart.chartArea;
    if (!area) return hexToRgba(color, opacity); // not laid out yet
    const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, hexToRgba(color, opacity));
    g.addColorStop(1, hexToRgba(color, 0));
    return g;
  };
}
