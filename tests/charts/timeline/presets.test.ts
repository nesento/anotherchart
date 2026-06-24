import { describe, it, expect } from 'vitest';
import { defaultRangePresets } from '../../../src/charts/timeline/controls/presets';

const DAY = 24 * 60 * 60 * 1000;

describe('defaultRangePresets', () => {
  it('always ends with a full-range "Max" entry', () => {
    const p = defaultRangePresets(0);
    expect(p).toEqual([{ label: 'Max' }]);
    expect(p[p.length - 1].durationMs).toBeUndefined();
  });

  it('includes only ladder entries shorter than the span', () => {
    const labels = defaultRangePresets(30 * DAY).map((p) => p.label);
    // 1D and 1W are < 30d; 1M is exactly 30d so excluded.
    expect(labels).toEqual(['1D', '1W', 'Max']);
  });

  it('scales up for a long span', () => {
    const labels = defaultRangePresets(400 * DAY).map((p) => p.label);
    expect(labels).toEqual(['1D', '1W', '1M', '3M', '6M', '1Y', 'Max']);
  });

  it('attaches durationMs to non-Max presets', () => {
    const oneWeek = defaultRangePresets(30 * DAY).find((p) => p.label === '1W');
    expect(oneWeek?.durationMs).toBe(7 * DAY);
  });
});
