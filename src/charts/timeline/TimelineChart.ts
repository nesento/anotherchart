import { BaseChart } from '../../core/BaseChart';
import type { Timestamp } from '../../core/types';
import { ChartEngine } from './ChartEngine';
import { Navigator } from './navigator/Navigator';
import { toEpochMs } from '../../shared/time';
import type {
  Annotation,
  Dataset,
  NavigatorOptions,
  TimelineConfig,
  TimelineEvents,
} from './types';

/**
 * Public facade for the timeline / multi-dimensional time-series chart.
 * The only class consumers instantiate for this chart type.
 *
 * Layout: a flex column with the main chart on top and (optionally) the
 * navigator strip below.
 */
export class TimelineChart extends BaseChart<TimelineEvents> {
  private readonly root: HTMLElement;
  private readonly engine: ChartEngine;
  private readonly navigator: Navigator | null;
  private datasets: Dataset[];
  private annotations: Annotation[];

  constructor(target: HTMLElement | string, config: TimelineConfig = {}) {
    super(target);
    this.datasets = config.datasets ?? [];
    this.annotations = config.annotations ?? [];

    if (config.onMarkerActive) {
      this.on('markerActive', config.onMarkerActive);
    }

    // --- Layout ---
    const { root, mainMount, navMount } = buildLayout(config.navigator);
    this.root = root;
    this.container.appendChild(root);

    this.engine = new ChartEngine(
      mainMount,
      (payload) => this.emit('markerActive', payload),
      { showAnnotations: config.showAnnotations, maxTimeTicks: config.maxTimeTicks },
    );
    this.engine.render(this.datasets);
    this.engine.setAnnotations(this.annotations);

    this.navigator = navMount
      ? new Navigator({
          mount: navMount,
          datasets: this.datasets,
          options: toNavigatorOptions(config.navigator),
          onRangeChange: (start, end) => this.engine.setSubrange(start, end),
        })
      : null;
  }

  /** Replace all series. */
  setDatasets(datasets: Dataset[]): this {
    this.datasets = datasets;
    return this.update();
  }

  /** Append a single series. */
  addDataset(dataset: Dataset): this {
    this.datasets.push(dataset);
    return this.update();
  }

  /** Replace all annotations and repaint flags. */
  setAnnotations(annotations: Annotation[]): this {
    this.annotations = annotations;
    this.engine.setAnnotations(annotations);
    return this;
  }

  /** Toggle all annotation flags on/off. */
  setAnnotationsVisible(visible: boolean): this {
    this.engine.setAnnotationsVisible(visible);
    return this;
  }

  /** Current series (read-only copy). */
  getDatasets(): Dataset[] {
    return [...this.datasets];
  }

  /** Current annotations (read-only copy). */
  getAnnotations(): Annotation[] {
    return [...this.annotations];
  }

  /** Programmatically set the visible window by timestamp. */
  setSubrange(start: Timestamp, end: Timestamp): this {
    const s = toEpochMs(start);
    const e = toEpochMs(end);
    this.engine.setSubrange(s, e);
    this.navigator?.setWindowForRange(s, e);
    return this;
  }

  /** Restore the full time range. */
  resetSubrange(): this {
    this.engine.resetSubrange();
    this.navigator?.setWindowFull();
    return this;
  }

  update(): this {
    this.engine.render(this.datasets);
    this.navigator?.render(this.datasets);
    return this;
  }

  destroy(): void {
    this.navigator?.destroy();
    this.engine.destroy();
    this.disposeEvents();
    this.root.remove();
  }
}

function toNavigatorOptions(nav: TimelineConfig['navigator']): NavigatorOptions {
  return typeof nav === 'object' ? nav : {};
}

function buildLayout(nav: TimelineConfig['navigator']): {
  root: HTMLElement;
  mainMount: HTMLElement;
  navMount: HTMLElement | null;
} {
  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-direction:column;height:100%;width:100%;';

  const mainMount = document.createElement('div');
  mainMount.style.cssText = 'position:relative;flex:1 1 auto;min-height:0;';
  root.appendChild(mainMount);

  let navMount: HTMLElement | null = null;
  if (nav) {
    const height = toNavigatorOptions(nav).height ?? 64;
    navMount = document.createElement('div');
    navMount.style.cssText = `position:relative;flex:0 0 auto;height:${height}px;margin-top:8px;`;
    root.appendChild(navMount);
  }

  return { root, mainMount, navMount };
}
