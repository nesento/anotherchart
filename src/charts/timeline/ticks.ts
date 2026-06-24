/**
 * Intelligent tick thinning for the time axis (request D). When the axis would
 * show more labels than `max`, keep an evenly spaced subset that ALWAYS includes
 * the first and last tick, so the visible start and end are never dropped.
 *
 * Pure + index-based, so it's unit-tested without a chart.
 */

/** Evenly spaced indices across [0, length-1], always including both ends. */
export function decimateIndices(length: number, max: number): number[] {
  if (length <= 0) return [];
  if (max <= 1) return [0];
  if (length <= max) return Array.from({ length }, (_, i) => i);

  const step = (length - 1) / (max - 1);
  const seen = new Set<number>();
  const out: number[] = [];
  for (let i = 0; i < max; i++) {
    const idx = Math.round(i * step);
    if (!seen.has(idx)) {
      seen.add(idx);
      out.push(idx);
    }
  }
  return out;
}

/** Keep an evenly spaced subset of `items`, preserving the first and last. */
export function decimateKeepingEnds<T>(items: T[], max: number): T[] {
  return decimateIndices(items.length, max).map((i) => items[i]);
}
