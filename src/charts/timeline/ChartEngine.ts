import {
  Chart,
  type ChartConfiguration,
  type ChartOptions,
  type Plugin,
  type Scale,
  type Tick,
} from 'chart.js';
import './chartSetup'; // registers the Chart.js components we use + date adapter

import type { Annotation, AnnotationPayload } from './types';
import type { Timestamp } from '../../core/types';
import type { NormalizedSeries } from './series';
import { toEpochMs } from '../../shared/time';
import { buildChartData } from './DataPipeline';
import { createMarkerPlugin, type MarkerState } from './annotations/MarkerPlugin';
import { decimateKeepingEnds } from './ticks';

// Chart.js's built-in legend label generator, reused so we only tweak colors.
const defaultGenerateLabels = Chart.defaults.plugins.legend.labels.generateLabels;

export interface EngineOptions {
  showAnnotations?: boolean;
  maxTimeTicks?: number;
  /** Background color behind the x-axis labels. `true` = light gray. */
  xLabelBackground?: boolean | string;
  /** Called after layout with the plot insets, so the navigator can align. */
  onLayout?: (insets: { left: number; right: number }) => void;
}

const DEFAULT_X_LABEL_BG = '#f3f4f6';

function resolveXLabelBg(opt: boolean | string | undefined): string | null {
  if (opt === true) return DEFAULT_X_LABEL_BG;
  if (typeof opt === 'string') return opt;
  return null;
}

// Adds breathing room between the legend and the plot area by padding the
// legend box height (Chart.js has no direct legend-to-chart gap option).
const LEGEND_GAP = 12;
const legendSpacingPlugin: Plugin = {
  id: 'anotherchartLegendSpacing',
  // afterInit: chart.legend exists by now, still before the first layout/fit.
  // Wrap the legend's fit() to reserve a few extra px below it.
  afterInit(chart: Chart): void {
    const legend = chart.legend;
    if (!legend) return;
    const originalFit = legend.fit.bind(legend);
    legend.fit = (): void => {
      originalFit();
      legend.height += LEGEND_GAP;
    };
  },
};

/**
 * Owns the Chart.js instance lifecycle for a timeline chart. Pure data shaping
 * lives in DataPipeline + ScaleManager; this class only talks to Chart.js.
 */
export class ChartEngine {
  private readonly canvas: HTMLCanvasElement;
  private chart: Chart | null = null;
  private readonly markerState: MarkerState;
  private readonly maxTimeTicks: number;
  private readonly xLabelBackground: string | null;
  private readonly onLayout?: (insets: { left: number; right: number }) => void;

  constructor(
    container: HTMLElement,
    onMarkerActive: (payload: AnnotationPayload) => void,
    options: EngineOptions = {},
  ) {
    this.canvas = document.createElement('canvas');
    container.appendChild(this.canvas);
    this.maxTimeTicks = options.maxTimeTicks ?? 8;
    this.xLabelBackground = resolveXLabelBg(options.xLabelBackground);
    this.onLayout = options.onLayout;
    this.markerState = {
      annotations: [],
      onActive: onMarkerActive,
      visible: options.showAnnotations ?? true,
      version: 0,
    };
  }

  /** Plot-area insets (px): left axis width and right axis width. */
  getInsets(): { left: number; right: number } | null {
    if (!this.chart) return null;
    return { left: this.chart.chartArea.left, right: this.chart.width - this.chart.chartArea.right };
  }

  /** Replace annotations and repaint flags without rebuilding the chart. */
  setAnnotations(annotations: Annotation[]): void {
    this.markerState.annotations = annotations;
    this.markerState.version += 1; // invalidate the placement cache
    this.chart?.update('none');
  }

  /** Toggle all flags on/off. */
  setAnnotationsVisible(visible: boolean): void {
    this.markerState.visible = visible;
    this.markerState.version += 1;
    this.chart?.update('none');
  }

  render(series: NormalizedSeries[]): void {
    this.markerState.version += 1; // data positions changed -> invalidate placements
    const { datasets: chartDatasets, scales } = buildChartData(series);
    const data = { datasets: chartDatasets };

    if (!this.chart) {
      this.chart = new Chart(this.canvas, this.buildConfig(data, scales.yScales));
      return;
    }

    // Rebuild the scale options from a FRESH x config (preserving any active
    // subrange). Reusing the previously-resolved x scale object makes Chart.js
    // log "Ignoring resolver passed as options for scale: x".
    const prevX = this.chart.options.scales?.x as { min?: unknown; max?: unknown } | undefined;
    const x = this.xScaleConfig();
    if (prevX?.min != null) x.min = prevX.min;
    if (prevX?.max != null) x.max = prevX.max;

    this.chart.data = data;
    this.chart.options.scales = { x, ...scales.yScales } as ChartOptions['scales'];
    this.chart.update();
  }

  setSubrange(start: Timestamp, end: Timestamp): void {
    const scale = this.chart?.options.scales?.x;
    if (scale) {
      scale.min = toEpochMs(start);
      scale.max = toEpochMs(end);
      this.chart!.update();
    }
  }

  resetSubrange(): void {
    const scale = this.chart?.options.scales?.x;
    if (scale) {
      delete scale.min;
      delete scale.max;
      this.chart!.update();
    }
  }

  destroy(): void {
    this.chart?.destroy();
    this.chart = null;
    this.canvas.remove();
  }

  // Fresh x-axis (time) scale config. Built anew on every render so we never
  // feed a previously-resolved scale object back to Chart.js. `min`/`max` are
  // layered on top by the caller to preserve an active subrange.
  private xScaleConfig(): Record<string, unknown> {
    return {
      type: 'time',
      // Thin labels to avoid crowding; afterBuildTicks keeps first+last.
      ticks: { autoSkip: false, maxRotation: 0 },
      afterBuildTicks: (axis: Scale): void => {
        axis.ticks = decimateKeepingEnds(axis.ticks as Tick[], this.maxTimeTicks);
      },
    };
  }

  // Reports plot insets after layout (for navigator alignment) and paints the
  // optional background band behind the x-axis labels.
  private layoutAndBackgroundPlugin(): Plugin {
    return {
      id: 'anotherchartLayout',
      afterLayout: (chart: Chart): void => {
        this.onLayout?.({ left: chart.chartArea.left, right: chart.width - chart.chartArea.right });
      },
      beforeDraw: (chart: Chart): void => {
        if (!this.xLabelBackground) return;
        const ctx = chart.ctx;
        const top = chart.chartArea.bottom;
        ctx.save();
        ctx.fillStyle = this.xLabelBackground;
        ctx.fillRect(0, top, chart.width, chart.height - top);
        ctx.restore();
      },
    };
  }

  private buildConfig(
    data: ChartConfiguration['data'],
    yScales: Record<string, unknown>,
  ): ChartConfiguration {
    return {
      // Base type; per-dataset `type` (line|bar) overrides this for mixed charts.
      type: 'line',
      data,
      plugins: [
        createMarkerPlugin(this.markerState),
        legendSpacingPlugin,
        this.layoutAndBackgroundPlugin(),
      ],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        parsing: false, // data is already {x: epochMs, y: value}
        scales: {
          x: this.xScaleConfig(),
          ...yScales,
        } as ChartOptions['scales'],
        // Shared crosshair tooltip: one box listing every series at the cursor X.
        interaction: { mode: 'index', intersect: false },
        plugins: {
          tooltip: { mode: 'index', intersect: false },
          legend: {
            position: 'top',
            align: 'start', // top-left
            labels: {
              // Circle swatches instead of rectangles.
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              // Force the dot to the series LINE color (borderColor). Without
              // this, point-style swatches pick up per-point styling — e.g. a
              // white pointBorderColor from highlightLastPoint would render the
              // dot white/invisible, and gradient fills give a faded swatch.
              generateLabels: (chart): ReturnType<typeof defaultGenerateLabels> => {
                const items = defaultGenerateLabels(chart);
                items.forEach((item, i) => {
                  const ds = chart.data.datasets[item.datasetIndex ?? i] as
                    | { borderColor?: unknown }
                    | undefined;
                  const color =
                    typeof ds?.borderColor === 'string' ? ds.borderColor : (item.strokeStyle as string);
                  item.fillStyle = color;
                  item.strokeStyle = color;
                });
                return items;
              },
            },
          },
        },
      },
    };
  }
}
