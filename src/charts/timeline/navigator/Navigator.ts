import { Chart, type ChartOptions, type ChartDataset, registerables } from 'chart.js';
import 'chartjs-adapter-date-fns';

import type { Dataset, NavigatorOptions } from '../types';
import { toEpochMs } from '../../../shared/time';
import { colorAt } from '../../../shared/color';
import { computeTimeDomain } from '../DataPipeline';
import { windowToRange, rangeToWindow, type TimeDomain } from './range';

Chart.register(...registerables); // idempotent; safe if already registered

const HANDLE_W = 10; // px
const MIN_GAP = 0.02; // minimum window width as a fraction of the domain

type DragKind = 'left' | 'right' | 'window';

export interface NavigatorDeps {
  mount: HTMLElement;
  datasets: Dataset[];
  options: NavigatorOptions;
  /** Called with absolute timestamps as the window moves (FR-3.3). */
  onRangeChange: (start: number, end: number) => void;
}

/**
 * Phase 3 navigator: a compact second canvas showing 100% of the data, with two
 * draggable HTML handles and a draggable window body. Dragging converts pixel
 * fractions to timestamps and drives the main chart's subrange. Visual updates
 * are immediate; range emission is rAF-throttled so the main chart never thrashes.
 */
export class Navigator {
  private readonly mount: HTMLElement;
  private readonly onRangeChange: (s: number, e: number) => void;
  private readonly handleColor: string;

  private readonly canvas: HTMLCanvasElement;
  private inner!: HTMLElement; // holds canvas + overlay; inset to align with the main plot
  private overlay!: HTMLElement;
  private leftShade!: HTMLElement;
  private rightShade!: HTMLElement;
  private windowEl!: HTMLElement;
  private leftHandle!: HTMLElement;
  private rightHandle!: HTMLElement;

  private chart: Chart | null = null;
  private domain: TimeDomain = { min: 0, max: 1 };
  private leftPct = 0;
  private rightPct = 1;

  private rafId = 0;
  private cleanupDrag: (() => void) | null = null;

  constructor(deps: NavigatorDeps) {
    this.mount = deps.mount;
    this.onRangeChange = deps.onRangeChange;
    this.handleColor = deps.options.handleColor ?? '#2563eb';
    this.canvas = document.createElement('canvas');

    this.buildDom();
    this.render(deps.datasets);

    if (deps.options.initialRange) {
      const [s, e] = deps.options.initialRange;
      this.setWindowForRange(toEpochMs(s), toEpochMs(e));
      this.emit(); // apply the initial subrange to the main chart
    }
  }

  /** (Re)build the mini chart and recompute the domain. */
  render(datasets: Dataset[]): void {
    this.domain = computeTimeDomain(datasets);
    const data = { datasets: toMiniDatasets(datasets) };

    if (!this.chart) {
      this.chart = new Chart(this.canvas, { type: 'line', data, options: miniOptions() });
    } else {
      this.chart.data = data;
      this.chart.update('none');
    }
    this.updateDom();
  }

  /** Move the window to reflect a programmatic range, without emitting. */
  setWindowForRange(start: number, end: number): void {
    let [l, r] = rangeToWindow(this.domain, start, end);
    if (r - l < MIN_GAP) r = Math.min(1, l + MIN_GAP);
    this.leftPct = l;
    this.rightPct = r;
    this.updateDom();
  }

  /** Reset to the full range, without emitting. */
  setWindowFull(): void {
    this.leftPct = 0;
    this.rightPct = 1;
    this.updateDom();
  }

  /** Re-fit the mini chart (e.g. after being shown from a hidden state). */
  resize(): void {
    this.chart?.resize();
  }

  /** Inset the plot region (px) so it lines up with the main chart's plot area. */
  setInsets(left: number, right: number): void {
    this.inner.style.left = `${left}px`;
    this.inner.style.right = `${right}px`;
  }

  destroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.cleanupDrag?.();
    this.chart?.destroy();
    this.chart = null;
    this.mount.replaceChildren();
  }

  // --- DOM construction ---

  private buildDom(): void {
    const mount = this.mount;
    mount.style.position = 'relative';
    mount.style.userSelect = 'none';
    mount.style.touchAction = 'none';

    // Inner plot region; left/right are adjusted by setInsets() to line the
    // navigator up with the main chart's plot area (excluding its Y-axes).
    this.inner = el('position:absolute;top:0;bottom:0;left:0;right:0;');

    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    this.inner.appendChild(this.canvas);

    this.overlay = el('position:absolute;inset:0;');

    const shade = 'position:absolute;top:0;bottom:0;background:rgba(15,23,42,0.10);pointer-events:none;';
    this.leftShade = el(shade + 'left:0;');
    this.rightShade = el(shade + 'right:0;');

    this.windowEl = el(
      `position:absolute;top:0;bottom:0;cursor:grab;` +
        `border-left:1px solid ${this.handleColor};border-right:1px solid ${this.handleColor};`,
    );

    const handle =
      `position:absolute;top:0;bottom:0;width:${HANDLE_W}px;` +
      `background:${this.handleColor};opacity:0.85;border-radius:3px;cursor:ew-resize;`;
    this.leftHandle = el(handle);
    this.rightHandle = el(handle);

    this.overlay.append(this.leftShade, this.rightShade, this.windowEl, this.leftHandle, this.rightHandle);
    this.inner.appendChild(this.overlay);
    mount.appendChild(this.inner);

    this.leftHandle.addEventListener('pointerdown', (e) => this.startDrag(e, 'left'));
    this.rightHandle.addEventListener('pointerdown', (e) => this.startDrag(e, 'right'));
    this.windowEl.addEventListener('pointerdown', (e) => this.startDrag(e, 'window'));
  }

  private updateDom(): void {
    const lp = this.leftPct * 100;
    const rp = this.rightPct * 100;
    this.leftShade.style.width = `${lp}%`;
    this.rightShade.style.width = `${100 - rp}%`;
    this.windowEl.style.left = `${lp}%`;
    this.windowEl.style.width = `${rp - lp}%`;
    this.leftHandle.style.left = `calc(${lp}% - ${HANDLE_W / 2}px)`;
    this.rightHandle.style.left = `calc(${rp}% - ${HANDLE_W / 2}px)`;
  }

  // --- Dragging ---

  private startDrag(e: PointerEvent, kind: DragKind): void {
    e.preventDefault();
    const rect = this.overlay.getBoundingClientRect();
    const startX = e.clientX;
    const startLeft = this.leftPct;
    const startRight = this.rightPct;
    if (kind === 'window') this.windowEl.style.cursor = 'grabbing';

    const move = (ev: PointerEvent): void => {
      const dPct = (ev.clientX - startX) / rect.width;
      if (kind === 'left') {
        this.leftPct = clamp(startLeft + dPct, 0, this.rightPct - MIN_GAP);
      } else if (kind === 'right') {
        this.rightPct = clamp(startRight + dPct, this.leftPct + MIN_GAP, 1);
      } else {
        const width = startRight - startLeft;
        const l = clamp(startLeft + dPct, 0, 1 - width);
        this.leftPct = l;
        this.rightPct = l + width;
      }
      this.updateDom();
      this.scheduleEmit();
    };

    const up = (): void => {
      this.cleanupDrag?.();
      this.cleanupDrag = null;
      this.windowEl.style.cursor = 'grab';
      this.emit(); // ensure the final position is applied
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    this.cleanupDrag = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }

  private scheduleEmit(): void {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.emit();
    });
  }

  private emit(): void {
    const [start, end] = windowToRange(this.domain, this.leftPct, this.rightPct);
    this.onRangeChange(start, end);
  }
}

function el(css: string): HTMLDivElement {
  const d = document.createElement('div');
  d.style.cssText = css;
  return d;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/** Each series normalized to [0,1] so all are visible in the silhouette. */
function toMiniDatasets(datasets: Dataset[]): ChartDataset[] {
  return datasets.map((ds, i) => {
    let min = Infinity;
    let max = -Infinity;
    for (const p of ds.data) {
      if (p.value < min) min = p.value;
      if (p.value > max) max = p.value;
    }
    const span = max - min || 1;
    const color = ds.color ?? colorAt(i);
    const points = ds.data.map((p) => ({ x: toEpochMs(p.timestamp), y: (p.value - min) / span }));

    return {
      type: 'line',
      data: points as unknown as ChartDataset['data'],
      borderColor: color,
      borderWidth: 1,
      pointRadius: 0,
      fill: false,
      tension: 0.25,
    } as ChartDataset;
  });
}

function miniOptions(): ChartOptions {
  return {
    responsive: true,
    maintainAspectRatio: false,
    parsing: false,
    animation: false,
    scales: {
      // A minimal time axis: a few subtle date labels, no grid.
      x: {
        type: 'time',
        display: true,
        grid: { display: false, drawTicks: false },
        border: { display: false },
        ticks: {
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 5,
          padding: 2,
          color: '#9ca3af',
          font: { size: 10 },
        },
      },
      y: { display: false, min: -0.05, max: 1.05 },
    },
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false },
    },
    events: [], // no hit-testing; the overlay handles all interaction
  };
}
