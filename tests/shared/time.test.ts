import { describe, it, expect } from 'vitest';
import { toEpochMs } from '../../src/shared/time';

describe('toEpochMs', () => {
  it('passes numbers through unchanged', () => {
    expect(toEpochMs(1_700_000_000_000)).toBe(1_700_000_000_000);
  });

  it('parses ISO strings to epoch ms', () => {
    expect(toEpochMs('2026-01-01T00:00:00Z')).toBe(Date.parse('2026-01-01T00:00:00Z'));
  });

  it('throws on unparseable strings', () => {
    expect(() => toEpochMs('not-a-date')).toThrow(/unparseable timestamp/);
  });
});
