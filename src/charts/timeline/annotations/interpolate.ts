export interface Pt {
  x: number;
  y: number;
}

/**
 * Linear-interpolate the y value at `x` over points sorted ascending by x.
 * Binary search — O(log n) instead of a linear scan, since this runs once per
 * annotation when flag placements are (re)computed. Clamps to the endpoints.
 */
export function valueAt(points: Pt[], x: number): number | null {
  const n = points.length;
  if (n === 0) return null;
  if (x <= points[0].x) return points[0].y;
  if (x >= points[n - 1].x) return points[n - 1].y;

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].x <= x) lo = mid;
    else hi = mid;
  }

  const a = points[lo];
  const b = points[hi];
  const t = (x - a.x) / (b.x - a.x || 1);
  return a.y + (b.y - a.y) * t;
}
