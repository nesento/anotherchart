import { describe, it, expect } from 'vitest';
import { valueAt, type Pt } from '../../../src/charts/timeline/annotations/interpolate';

const pts: Pt[] = [
  { x: 0, y: 0 },
  { x: 10, y: 100 },
  { x: 20, y: 50 },
  { x: 30, y: 80 },
];

describe('valueAt', () => {
  it('returns null for no points', () => {
    expect(valueAt([], 5)).toBeNull();
  });

  it('clamps to the endpoints outside the range', () => {
    expect(valueAt(pts, -5)).toBe(0);
    expect(valueAt(pts, 999)).toBe(80);
  });

  it('returns exact values at vertices', () => {
    expect(valueAt(pts, 0)).toBe(0);
    expect(valueAt(pts, 10)).toBe(100);
    expect(valueAt(pts, 20)).toBe(50);
    expect(valueAt(pts, 30)).toBe(80);
  });

  it('linearly interpolates between vertices', () => {
    expect(valueAt(pts, 5)).toBe(50); // halfway 0..100
    expect(valueAt(pts, 15)).toBe(75); // halfway 100..50
    expect(valueAt(pts, 25)).toBe(65); // halfway 50..80
  });

  it('matches a brute-force linear scan across the range', () => {
    const brute = (x: number): number => {
      if (x <= pts[0].x) return pts[0].y;
      const n = pts.length;
      if (x >= pts[n - 1].x) return pts[n - 1].y;
      for (let i = 1; i < n; i++) {
        if (pts[i].x >= x) {
          const a = pts[i - 1];
          const b = pts[i];
          return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
        }
      }
      return pts[n - 1].y;
    };
    for (let x = -2; x <= 32; x += 0.5) {
      expect(valueAt(pts, x)).toBeCloseTo(brute(x), 10);
    }
  });
});
