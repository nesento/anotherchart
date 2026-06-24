import type { PointStyle } from 'chart.js';
import type { BaseChartConfig, Timestamp } from '../../core/types';

export type SeriesType = 'line' | 'bar';

export interface DataPoint {
  timestamp: Timestamp;
  value: number;
}

export interface Dataset {
  /** Stable unique key. */
  id: string;
  /** Rendering style. */
  type: SeriesType;
  data: DataPoint[];
  /** Legend/tooltip text. Defaults to `id`. */
  label?: string;
  /** Stroke/fill color. Defaults to the palette. */
  color?: string;
  /**
   * Series sharing a `yAxisGroup` share one Y-axis. Omit to let ScaleManager
   * auto-allocate an axis for very different magnitudes.
   */
  yAxisGroup?: string;

  // --- Line interpolation (B) ---
  /** Curve smoothing, 0 (straight) .. ~0.4 (smooth). Line only. */
  tension?: number;
  /** Cubic interpolation mode. `'monotone'` avoids overshoot. Line only. */
  cubicInterpolationMode?: 'default' | 'monotone';
  /** Step interpolation. Line only. */
  stepped?: boolean | 'before' | 'after' | 'middle';

  // --- Area fill (C) ---
  /** Fill below the line: `true` solid translucent, `'gradient'` fading down. */
  fill?: boolean | 'gradient';
  /** Fill opacity at the top (default 0.25). */
  fillOpacity?: number;

  // --- Line & point style (D) ---
  /** Line thickness in px. */
  lineWidth?: number;
  /** Dash pattern, e.g. `[6, 4]` for a dashed line. */
  borderDash?: number[];
  /** Marker shape (`'circle'`, `'rect'`, `'triangle'`, …). */
  pointStyle?: PointStyle;
  /** Marker radius. Lines default to 0 (no markers). */
  pointRadius?: number;
  /** Draw a single marker at the latest point (Google-Finance style). Line only. */
  highlightLastPoint?: boolean;
}

export interface Annotation {
  id: string;
  /** Which series the flag's stem anchors to. */
  datasetId: string;
  /** X position on the timeline. */
  timestamp: Timestamp;
  /** Short glyph painted on the canvas, e.g. "A". */
  label: string;
  /** Flag badge background color. Default dark slate. */
  color?: string;
  /** Flag label text color. Default white. */
  textColor?: string;
  /** Forwarded to onMarkerActive; not painted. */
  title?: string;
  /** Full comment body — rendered by the host app's HTML, not the canvas. */
  body?: string;
}

/** Payload handed to onMarkerActive / the 'markerActive' event. */
export interface AnnotationPayload {
  id: string;
  datasetId: string;
  label: string;
  title?: string;
  body?: string;
  /** Pixel position of the flag, for placing a popover. */
  anchor: { x: number; y: number };
}

export interface NavigatorOptions {
  /** Navigator strip height in px. Default 64. */
  height?: number;
  handleColor?: string;
  /** Initial visible window. Defaults to the full range. */
  initialRange?: [Timestamp, Timestamp];
}

/** A toggle button's text. `label` is static; `onText`/`offText` swap per state. */
export interface ToggleButtonOptions {
  label?: string;
  onText?: string;
  offText?: string;
}

/** A quick range button: window of `durationMs` ending at the latest point. */
export interface RangePreset {
  label: string;
  /** Window length in ms. Omit for the full range ("Max"). */
  durationMs?: number;
}

/** Built-in top toolbar (Google-Finance style range row + toggles). */
export interface ToolbarOptions {
  /**
   * Range quick-select buttons. Omit for intelligent defaults from the data
   * span, pass an array to customize, or `false` to hide the range row.
   */
  rangePresets?: RangePreset[] | false;
  /** Comments on/off button. `false` hides it; an object customizes its text. */
  annotationsToggle?: boolean | ToggleButtonOptions;
  /** Range-selector (navigator) on/off button. `false` hides it. */
  navigatorToggle?: boolean | ToggleButtonOptions;
}

export interface TimelineConfig extends BaseChartConfig {
  datasets?: Dataset[];
  annotations?: Annotation[];
  navigator?: boolean | NavigatorOptions;
  onMarkerActive?: (marker: AnnotationPayload) => void;
  /** Initial annotation visibility. Default `true`. */
  showAnnotations?: boolean;
  /** Max number of time-axis labels before intelligent thinning. Default 8. */
  maxTimeTicks?: number;
  /** Background color band behind the x-axis labels. `true` = light gray. */
  xLabelBackground?: boolean | string;
  /** Built-in top toolbar. `true` for defaults, or an object to configure it. */
  toolbar?: boolean | ToolbarOptions;
}

/** Event map for the TimelineChart event bus. */
export interface TimelineEvents extends Record<string, unknown> {
  markerActive: AnnotationPayload;
}
