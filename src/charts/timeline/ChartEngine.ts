import {
  Chart,
  type ChartConfiguration,
  type ChartOptions,
  type Plugin,
  type Scale,
  type Tick,
  registerables,
} from 'chart.js';
// Registers the date-fns time adapter so the consumer never configures one.
import 'chartjs-adapter-date-fns';

import type { Annotation, Dataset, AnnotationPayload } from './types';
import type { Timestamp } from '../../core/types';
import { toEpochMs } from '../../shared/time';
import { buildChartData } from './DataPipeline';
import { createMarkerPlugin, type MarkerState } from './annotations/MarkerPlugin';
import { decimateKeepingEnds } from './ticks';

// Register all Chart.js controllers/elements/scales once on module load.
Chart.register(...registerables);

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
  afterInit(chart: Chart): void {
    const legend = chart.legend as unknown as { fit: () => void; height: number } | undefined;
    if (!legend) return;
    const originalFit = legend.fit;
    legend.fit = function fit(this: { height: number }): void {
      originalFit.call(this);
      this.height += LEGEND_GAP;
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
    this.chart?.update('none');
  }

  /** Toggle all flags on/off. */
  setAnnotationsVisible(visible: boolean): void {
    this.markerState.visible = visible;
    this.chart?.update('none');
  }

  render(datasets: Dataset[]): void {
    const { datasets: chartDatasets, scales } = buildChartData(datasets);
    const data = { datasets: chartDatasets };

    if (!this.chart) {
      this.chart = new Chart(this.canvas, this.buildConfig(data, scales.yScales));
    } else {
      // Preserve any active subrange across data updates.
      const x = this.chart.options.scales?.x;
      this.chart.data = data;
      this.chart.options.scales = { x, ...scales.yScales } as ChartOptions['scales'];
      this.chart.update();
    }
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
          x: {
            type: 'time',
            // Thin labels to avoid crowding; afterBuildTicks keeps first+last.
            ticks: { autoSkip: false, maxRotation: 0 },
            afterBuildTicks: (axis: Scale): void => {
              axis.ticks = decimateKeepingEnds(axis.ticks as Tick[], this.maxTimeTicks);
            },
          },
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
