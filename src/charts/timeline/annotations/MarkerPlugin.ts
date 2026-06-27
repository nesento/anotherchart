import type { Chart, Plugin } from 'chart.js';
import type { Annotation, AnnotationPayload } from '../types';
import { toEpochMs } from '../../../shared/time';
import { assignStacks, type FlagX } from './collision';
import { hitTestHeads, type HeadBox } from './hitTest';
import { valueAt } from './interpolate';

// Visual constants (px).
const STEM_BASE = 22; // gap between the plot line and the first flag head
const FLAG_W = 18;
const FLAG_HEIGHT = 18;
const STACK_STEP = FLAG_HEIGHT + 2; // vertical step between stacked heads
const PROXIMITY = 16; // FR-4.2 clustering radius
const HALF_W = FLAG_W / 2;

export interface MarkerState {
  annotations: Annotation[];
  onActive: (payload: AnnotationPayload) => void;
  /** Global on/off for all flags. */
  visible: boolean;
  /** Bumped by the engine when annotations/data change, to invalidate the placement cache. */
  version: number;
}

interface PlacedFlag extends HeadBox {
  annotation: Annotation;
  /** Anchor Y on the plot line, where the stem starts. */
  ay: number;
}

/**
 * Chart.js plugin that paints lettered flags anchored to a series' plot line and
 * routes hover/click out to `state.onActive`. Hover never forces a chart
 * re-render (perf rule, Risk 1) — it only mutates the cursor and fires callbacks.
 */
export function createMarkerPlugin(state: MarkerState): Plugin {
  let placed: PlacedFlag[] = [];
  let cacheSig = ''; // placements only change with data/annotations, zoom, or size
  let hoveredId: string | null = null;
  let suppressTooltip = false; // true while the cursor is over a flag head

  return {
    id: 'anotherchartMarkers',

    afterDraw(chart: Chart): void {
      if (!state.visible) {
        placed = []; // also disables hit-testing while hidden
        cacheSig = '';
        return;
      }

      // Recompute placements only when an input changes — not on every paint
      // (hover/tooltip frames reuse the cache).
      const area = chart.chartArea;
      const xs = chart.scales.x as { min?: number; max?: number } | undefined;
      const sig = `${state.version}|${area.left},${area.top},${area.right},${area.bottom}|${xs?.min},${xs?.max}`;
      if (sig !== cacheSig) {
        placed = computePlacements(chart, state.annotations);
        cacheSig = sig;
      }
      if (placed.length === 0) return;

      const ctx = chart.ctx;
      ctx.save();
      for (const flag of placed) {
        drawFlag(ctx, flag);
      }
      ctx.restore();
    },

    // Cancel the default index tooltip while hovering a flag (FR-4.4). Returning
    // false skips tooltip painting for this frame — no extra render is forced.
    beforeTooltipDraw(): boolean | void {
      if (suppressTooltip) return false;
    },

    afterEvent(chart: Chart, args: { event: { type: string; x: number | null; y: number | null } }): void {
      const e = args.event;

      if (e.type === 'mouseout') {
        suppressTooltip = false;
        hoveredId = null;
        chart.canvas.style.cursor = 'default';
        return;
      }
      if (e.x == null || e.y == null) return;
      if (e.type !== 'mousemove' && e.type !== 'click') return;

      const hitId = hitTestHeads(e.x, e.y, placed);

      if (e.type === 'click') {
        if (hitId) fire(hitId);
        return;
      }

      // mousemove: cursor feedback, tooltip suppression, fire on hover-enter.
      suppressTooltip = hitId != null;
      chart.canvas.style.cursor = hitId ? 'pointer' : 'default';
      if (hitId && hitId !== hoveredId) {
        hoveredId = hitId;
        fire(hitId);
      } else if (!hitId) {
        hoveredId = null;
      }
    },
  };

  function fire(id: string): void {
    const flag = placed.find((f) => f.id === id);
    if (!flag) return;
    const a = flag.annotation;
    state.onActive({
      id: a.id,
      datasetId: a.datasetId,
      label: a.label,
      title: a.title,
      body: a.body,
      anchor: { x: flag.cx, y: flag.top },
    });
  }
}

/** Resolve every annotation to a pixel-placed flag (skips unresolvable ones). */
function computePlacements(chart: Chart, annotations: Annotation[]): PlacedFlag[] {
  const xScale = chart.scales.x;
  if (!xScale || annotations.length === 0) return [];

  // First pass: anchor X/Y on the line.
  const anchored: Array<{ a: Annotation; ax: number; ay: number }> = [];
  for (const a of annotations) {
    const di = chart.data.datasets.findIndex(
      (d) => (d as { _acId?: string })._acId === a.datasetId,
    );
    if (di < 0) continue;
    // Flags ride along with their series: hidden series -> hidden flags.
    if (chart.getDatasetMeta(di).hidden) continue;

    const dataset = chart.data.datasets[di];
    const yScale = chart.scales[(dataset as { yAxisID?: string }).yAxisID ?? ''];
    if (!yScale) continue;

    const ts = toEpochMs(a.timestamp);
    const points = dataset.data as unknown as Array<{ x: number; y: number }>;
    const value = valueAt(points, ts);
    if (value == null) continue;

    anchored.push({
      a,
      ax: xScale.getPixelForValue(ts),
      ay: yScale.getPixelForValue(value),
    });
  }

  // Second pass: stacking + head boxes.
  const stacks = assignStacks(anchored.map<FlagX>(({ a, ax }) => ({ id: a.id, x: ax })), PROXIMITY);

  return anchored.map(({ a, ax, ay }) => {
    const k = stacks.get(a.id) ?? 0;
    const bottom = ay - STEM_BASE - k * STACK_STEP;
    const top = bottom - FLAG_HEIGHT;
    return { id: a.id, annotation: a, cx: ax, top, bottom, halfWidth: HALF_W, ay };
  });
}

function drawFlag(ctx: CanvasRenderingContext2D, flag: PlacedFlag): void {
  const ax = flag.cx;
  const ay = flag.ay;

  // Stem
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax, flag.bottom);
  ctx.stroke();

  // Head (rounded square badge) — per-annotation colors with sensible defaults.
  const headColor = flag.annotation.color ?? '#1e293b';
  const textColor = flag.annotation.textColor ?? '#ffffff';
  const left = ax - flag.halfWidth;
  ctx.fillStyle = headColor;
  roundRect(ctx, left, flag.top, FLAG_W, FLAG_HEIGHT, 4);
  ctx.fill();

  // Letter
  ctx.fillStyle = textColor;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(flag.annotation.label, ax, (flag.top + flag.bottom) / 2 + 0.5);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
