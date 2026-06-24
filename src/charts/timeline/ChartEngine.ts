import {
  Chart,
  type ChartConfiguration,
  type ChartOptions,
  registerables,
} from 'chart.js';
// Registers the date-fns time adapter so the consumer never configures one.
import 'chartjs-adapter-date-fns';

import type { Annotation, Dataset, AnnotationPayload } from './types';
import type { Timestamp } from '../../core/types';
import { toEpochMs } from '../../shared/time';
import { buildChartData } from './DataPipeline';
import { createMarkerPlugin, type MarkerState } from './annotations/MarkerPlugin';

// Register all Chart.js controllers/elements/scales once on module load.
Chart.register(...registerables);

/**
 * Owns the Chart.js instance lifecycle for a timeline chart. Pure data shaping
 * lives in DataPipeline + ScaleManager; this class only talks to Chart.js.
 */
export class ChartEngine {
  private readonly canvas: HTMLCanvasElement;
  private chart: Chart | null = null;
  private readonly markerState: MarkerState;

  constructor(container: HTMLElement, onMarkerActive: (payload: AnnotationPayload) => void) {
    this.canvas = document.createElement('canvas');
    container.appendChild(this.canvas);
    this.markerState = { annotations: [], onActive: onMarkerActive };
  }

  /** Replace annotations and repaint flags without rebuilding the chart. */
  setAnnotations(annotations: Annotation[]): void {
    this.markerState.annotations = annotations;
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

  private buildConfig(
    data: ChartConfiguration['data'],
    yScales: Record<string, unknown>,
  ): ChartConfiguration {
    return {
      // Base type; per-dataset `type` (line|bar) overrides this for mixed charts.
      type: 'line',
      data,
      plugins: [createMarkerPlugin(this.markerState)],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        parsing: false, // data is already {x: epochMs, y: value}
        scales: {
          x: { type: 'time' },
          ...yScales,
        } as ChartOptions['scales'],
        // Shared crosshair tooltip: one box listing every series at the cursor X.
        interaction: { mode: 'index', intersect: false },
        plugins: {
          tooltip: { mode: 'index', intersect: false },
          legend: { position: 'top' },
        },
      },
    };
  }
}
