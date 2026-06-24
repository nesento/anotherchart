import { describe, it, expect } from 'vitest';
import { decimateIndices, decimateKeepingEnds } from '../../../src/charts/timeline/ticks';

describe('decimateIndices', () => {
  it('returns all indices when within the limit', () => {
    expect(decimateIndices(3, 8)).toEqual([0, 1, 2]);
  });

  it('thins to at most `max` indices', () => {
    expect(decimateIndices(100, 8).length).toBeLessThanOrEqual(8);
  });

  it('always keeps the first and last index', () => {
    const idx = decimateIndices(100, 8);
    expect(idx[0]).toBe(0);
    expect(idx[idx.length - 1]).toBe(99);
  });

  it('produces evenly spaced indices', () => {
    expect(decimateIndices(9, 5)).toEqual([0, 2, 4, 6, 8]);
  });

  it('handles degenerate inputs', () => {
    expect(decimateIndices(0, 5)).toEqual([]);
    expect(decimateIndices(5, 1)).toEqual([0]);
  });
});

describe('decimateKeepingEnds', () => {
  it('preserves the endpoints of the original array', () => {
    const arr = Array.from({ length: 50 }, (_, i) => i * 10);
    const out = decimateKeepingEnds(arr, 6);
    expect(out[0]).toBe(arr[0]);
    expect(out[out.length - 1]).toBe(arr[arr.length - 1]);
    expect(out.length).toBeLessThanOrEqual(6);
  });
});
