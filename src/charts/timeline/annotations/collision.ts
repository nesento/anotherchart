/**
 * Pure anti-collision stacking (FR-4.2). Flags whose anchor X positions fall
 * within `proximityPx` of a cluster are assigned increasing stack indices, so
 * the plugin can offset them vertically: Yoffset = Ybase − index * flagHeight.
 *
 * Side-effect-free and pixel-unit only, so it's unit-tested without a canvas.
 */

export interface FlagX {
  id: string;
  /** Anchor X in pixels. */
  x: number;
}

/**
 * Returns a map of flag id -> stack index (0 = bottom-most). Input order is
 * irrelevant; clustering is computed in ascending X.
 */
export function assignStacks(flags: FlagX[], proximityPx: number): Map<string, number> {
  const stacks = new Map<string, number>();
  const sorted = [...flags].sort((a, b) => a.x - b.x);

  let clusterAnchorX = Number.NEGATIVE_INFINITY;
  let clusterIndex = 0;

  for (const flag of sorted) {
    if (flag.x - clusterAnchorX <= proximityPx) {
      clusterIndex += 1;
    } else {
      clusterIndex = 0;
      clusterAnchorX = flag.x;
    }
    stacks.set(flag.id, clusterIndex);
  }

  return stacks;
}
