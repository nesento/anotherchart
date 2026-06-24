import { describe, it, expect } from 'vitest';
import { assignStacks, type FlagX } from '../../../src/charts/timeline/annotations/collision';

const flags = (...xs: Array<[string, number]>): FlagX[] => xs.map(([id, x]) => ({ id, x }));

describe('assignStacks', () => {
  it('keeps distant flags at stack 0', () => {
    const s = assignStacks(flags(['a', 0], ['b', 100]), 16);
    expect(s.get('a')).toBe(0);
    expect(s.get('b')).toBe(0);
  });

  it('stacks flags sharing the same X', () => {
    const s = assignStacks(flags(['a', 50], ['b', 50]), 16);
    expect(s.get('a')).toBe(0);
    expect(s.get('b')).toBe(1);
  });

  it('stacks a run within the proximity radius (H/I/J example)', () => {
    const s = assignStacks(flags(['h', 10], ['i', 18], ['j', 24]), 16);
    expect(s.get('h')).toBe(0);
    expect(s.get('i')).toBe(1);
    expect(s.get('j')).toBe(2);
  });

  it('starts a new cluster past the radius', () => {
    // a..b within 16; c is 40px from the cluster anchor -> new cluster
    const s = assignStacks(flags(['a', 0], ['b', 12], ['c', 40]), 16);
    expect(s.get('a')).toBe(0);
    expect(s.get('b')).toBe(1);
    expect(s.get('c')).toBe(0);
  });

  it('is independent of input order', () => {
    const s = assignStacks(flags(['b', 50], ['a', 50]), 16);
    // ascending-X tie-break: stable sort keeps b before a is not guaranteed,
    // but the set of stack indices assigned must be {0,1}.
    expect(new Set([s.get('a'), s.get('b')])).toEqual(new Set([0, 1]));
  });
});
