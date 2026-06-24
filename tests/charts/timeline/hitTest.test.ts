import { describe, it, expect } from 'vitest';
import { hitTestHeads, type HeadBox } from '../../../src/charts/timeline/annotations/hitTest';

const head = (id: string, cx: number, top: number): HeadBox => ({
  id,
  cx,
  top,
  bottom: top + 18,
  halfWidth: 9,
});

describe('hitTestHeads', () => {
  const heads = [head('a', 100, 50)];

  it('hits inside the box', () => {
    expect(hitTestHeads(100, 60, heads)).toBe('a');
    expect(hitTestHeads(108, 50, heads)).toBe('a'); // edge of half-width
  });

  it('misses outside X', () => {
    expect(hitTestHeads(120, 60, heads)).toBeNull();
  });

  it('misses outside Y', () => {
    expect(hitTestHeads(100, 10, heads)).toBeNull();
    expect(hitTestHeads(100, 90, heads)).toBeNull();
  });

  it('returns the top-most head when stacked heads overlap', () => {
    const stacked = [head('bottom', 100, 50), head('top', 100, 30)];
    expect(hitTestHeads(100, 45, stacked)).toBe('top');
  });

  it('returns null for no heads', () => {
    expect(hitTestHeads(0, 0, [])).toBeNull();
  });
});
