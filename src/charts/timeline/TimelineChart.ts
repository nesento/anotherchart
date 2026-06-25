import { BaseChart } from '../../core/BaseChart';
import type { Timestamp } from '../../core/types';
import { ChartEngine } from './ChartEngine';
import { Navigator } from './navigator/Navigator';
import { Toolbar } from './controls/Toolbar';
import { defaultRangePresets } from './controls/presets';
import { normalizeSeries, computeTimeDomain, type NormalizedSeries } from './series';
import { resolveConfig, type ResolvedConfig } from './config';
import { toEpochMs } from '../../shared/time';
import type { Annotation, Dataset, TimelineConfig, TimelineEvents } from './types';

/**
 * Public facade for the timeline / multi-dimensional time-series chart.
 * The only class consumers instantiate for this chart type.
 *
 * Layout: a flex column — optional toolbar, the main chart, and (optionally)
 * the navigator strip below.
 */
export class TimelineChart extends BaseChart<TimelineEvents> {
  private readonly root: HTMLElement;
  private readonly navMount: HTMLElement | null;
  private readonly engine: ChartEngine;
  private readonly navigator: Navigator | null;
  private readonly toolbar: Toolbar | null;
  private readonly toolbarUsesDefaultPresets: boolean;
  private datasets: Dataset[];
  private normalized: NormalizedSeries[]; // parsed once; shared by every consumer
  private annotations: Annotation[];
  private navigatorVisible = true;

  constructor(target: HTMLElement | string, config: TimelineConfig = {}) {
    super(target);
    const cfg = resolveConfig(config);
    this.datasets = cfg.datasets;
    this.normalized = normalizeSeries(this.datasets);
    this.annotations = cfg.annotations;
    this.toolbarUsesDefaultPresets = cfg.toolbar.usesDefaultPresets;

    if (cfg.onMarkerActive) {
      this.on('markerActive', cfg.onMarkerActive);
    }

    const { root, toolbarMount, mainMount, navMount } = buildLayout(cfg);
    this.root = root;
    this.navMount = navMount;
    this.container.appendChild(root);

    this.engine = new ChartEngine(mainMount, (payload) => this.emit('markerActive', payload), {
      showAnnotations: cfg.showAnnotations,
      maxTimeTicks: cfg.maxTimeTicks,
      xLabelBackground: cfg.xLabelBackground,
      // Keep the navigator's plot lined up with the main chart's plot area.
      onLayout: (insets) => this.navigator?.setInsets(insets.left, insets.right),
    });
    this.engine.render(this.normalized);
    this.engine.setAnnotations(this.annotations);

    this.navigator = navMount
      ? new Navigator({
          mount: navMount,
          series: this.normalized,
          options: cfg.navigator.options,
          onRangeChange: (start, end) => this.handleNavigatorDrag(start, end),
        })
      : null;

    // Initial alignment (the first afterLayout fired before the navigator existed).
    const insets = this.engine.getInsets();
    if (insets) this.navigator?.setInsets(insets.left, insets.right);

    this.toolbar = toolbarMount ? this.buildToolbar(toolbarMount, cfg) : null;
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

  /** Show/hide the navigator (range-selector) strip. */
  setNavigatorVisible(visible: boolean): this {
    this.navigatorVisible = visible;
    if (this.navMount) {
      this.navMount.style.display = visible ? '' : 'none';
      if (visible) this.navigator?.resize();
    }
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

  /** Show the last `durationMs` of data (a range preset). */
  applyLastRange(durationMs: number): this {
    const { min, max } = computeTimeDomain(this.normalized);
    return this.setSubrange(Math.max(min, max - durationMs), max);
  }

  /** Restore the full time range. */
  resetSubrange(): this {
    this.engine.resetSubrange();
    this.navigator?.setWindowFull();
    return this;
  }

  update(): this {
    this.normalized = normalizeSeries(this.datasets);
    this.engine.render(this.normalized);
    this.navigator?.render(this.normalized);
    if (this.toolbar && this.toolbarUsesDefaultPresets) {
      this.toolbar.setPresets(defaultRangePresets(this.dataSpan()));
    }
    return this;
  }

  destroy(): void {
    this.toolbar?.destroy();
    this.navigator?.destroy();
    this.engine.destroy();
    this.disposeEvents();
    this.root.remove();
  }

  /** A manual navigator drag: update the chart and drop any active range highlight. */
  private handleNavigatorDrag(start: number, end: number): void {
    this.engine.setSubrange(start, end);
    this.toolbar?.clearActiveRange();
  }

  private buildToolbar(mount: HTMLElement, cfg: ResolvedConfig): Toolbar {
    const presets =
      cfg.toolbar.rangePresets ??
      (cfg.toolbar.usesDefaultPresets ? defaultRangePresets(this.dataSpan()) : null);

    return new Toolbar({
      mount,
      presets,
      annotationsToggle: cfg.toolbar.annotationsToggle,
      navigatorToggle: cfg.toolbar.navigatorToggle,
      annotationsVisible: cfg.showAnnotations,
      navigatorVisible: this.navigatorVisible,
      onSelectRange: (durationMs) =>
        durationMs == null ? this.resetSubrange() : this.applyLastRange(durationMs),
      onToggleAnnotations: (visible) => this.setAnnotationsVisible(visible),
      onToggleNavigator: (visible) => this.setNavigatorVisible(visible),
    });
  }

  /** Total time span of the current data, in ms. */
  private dataSpan(): number {
    const { min, max } = computeTimeDomain(this.normalized);
    return max - min;
  }
}

function buildLayout(cfg: ResolvedConfig): {
  root: HTMLElement;
  toolbarMount: HTMLElement | null;
  mainMount: HTMLElement;
  navMount: HTMLElement | null;
} {
  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-direction:column;height:100%;width:100%;';

  let toolbarMount: HTMLElement | null = null;
  if (cfg.toolbar.enabled) {
    toolbarMount = document.createElement('div');
    toolbarMount.style.cssText = 'flex:0 0 auto;';
    root.appendChild(toolbarMount);
  }

  const mainMount = document.createElement('div');
  mainMount.style.cssText = 'position:relative;flex:1 1 auto;min-height:0;';
  root.appendChild(mainMount);

  let navMount: HTMLElement | null = null;
  if (cfg.navigator.enabled) {
    const height = cfg.navigator.options.height ?? 72;
    navMount = document.createElement('div');
    navMount.style.cssText = `position:relative;flex:0 0 auto;height:${height}px;margin-top:8px;`;
    root.appendChild(navMount);
  }

  return { root, toolbarMount, mainMount, navMount };
}
