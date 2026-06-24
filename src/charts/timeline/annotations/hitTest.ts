/**
 * Pure bounding-box hit testing for flag heads (FR-4.3). A flag is "targeted"
 * when the cursor is within the head's half-width on X and inside its vertical
 * span. When stacked heads overlap, the top-most (smallest `top`) wins.
 */

export interface HeadBox {
  id: string;
  /** Head center X in pixels. */
  cx: number;
  /** Head top / bottom Y in pixels (top < bottom). */
  top: number;
  bottom: number;
  /** Half the head width in pixels. */
  halfWidth: number;
}

export function hitTestHeads(mouseX: number, mouseY: number, heads: HeadBox[]): string | null {
  let bestId: string | null = null;
  let bestTop = Number.POSITIVE_INFINITY;

  for (const head of heads) {
    const insideX = Math.abs(mouseX - head.cx) <= head.halfWidth;
    const insideY = mouseY >= head.top && mouseY <= head.bottom;
    if (insideX && insideY && head.top < bestTop) {
      bestId = head.id;
      bestTop = head.top;
    }
  }

  return bestId;
}
