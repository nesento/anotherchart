import { describe, it, expect } from 'vitest';
import { windowToRange, rangeToWindow, clamp01 } from '../../../src/charts/timeline/navigator/range';

const domain = { min: 1000, max: 2000 };

describe('windowToRange', () => {
  it('maps fractions to absolute timestamps', () => {
    expect(windowToRange(domain, 0, 1)).toEqual([1000, 2000]);
    expect(windowToRange(domain, 0.25, 0.75)).toEqual([1250, 1750]);
  });
});

describe('rangeToWindow', () => {
  it('maps timestamps back to fractions', () => {
    expect(rangeToWindow(domain, 1250, 1750)).toEqual([0.25, 0.75]);
  });

  it('clamps out-of-domain timestamps to [0,1]', () => {
    expect(rangeToWindow(domain, 0, 5000)).toEqual([0, 1]);
  });

  it('round-trips with windowToRange', () => {
    const [s, e] = windowToRange(domain, 0.3, 0.8);
    expect(rangeToWindow(domain, s, e)).toEqual([0.3, 0.8]);
  });

  it('guards against a zero-width domain', () => {
    expect(rangeToWindow({ min: 5, max: 5 }, 5, 5)).toEqual([0, 0]);
  });
});

describe('clamp01', () => {
  it('clamps below, within, and above', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
    expect(clamp01(2)).toBe(1);
  });
});
