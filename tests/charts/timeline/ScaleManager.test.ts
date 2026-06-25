import { describe, it, expect } from 'vitest';
import { buildScales } from '../../../src/charts/timeline/ScaleManager';
import type { NormalizedSeries } from '../../../src/charts/timeline/series';

const ds = (id: string, values: number[], yAxisGroup?: string): NormalizedSeries => ({
  id,
  type: 'line',
  label: id,
  color: '#000',
  yAxisGroup,
  points: values.map((y, i) => ({ x: i * 1000, y })),
});

describe('buildScales', () => {
  it('puts wildly different magnitudes on separate axes (FR-1.3)', () => {
    const { axisFor, yScales } = buildScales([ds('small', [10, 50, 90]), ds('big', [500_000, 1_000_000])]);
    expect(axisFor.get('small')).not.toBe(axisFor.get('big'));
    expect(Object.keys(yScales)).toHaveLength(2);
  });

  it('shares one axis for similar-magnitude series', () => {
    const { axisFor, yScales } = buildScales([ds('a', [10, 20, 30]), ds('b', [40, 50, 60])]);
    expect(axisFor.get('a')).toBe(axisFor.get('b'));
    expect(Object.keys(yScales)).toHaveLength(1);
  });

  it('honors explicit yAxisGroup over magnitude bucketing', () => {
    // Different magnitudes but same explicit group -> one shared axis.
    const { axisFor, yScales } = buildScales([ds('a', [10], 'g'), ds('b', [1_000_000], 'g')]);
    expect(axisFor.get('a')).toBe(axisFor.get('b'));
    expect(Object.keys(yScales)).toHaveLength(1);
  });

  it('alternates axis position and draws gridlines only on the first', () => {
    const { yScales } = buildScales([ds('small', [10]), ds('big', [1_000_000])]);
    const scales = Object.values(yScales);
    expect(scales[0].position).toBe('left');
    expect(scales[0].grid.drawOnChartArea).toBe(true);
    expect(scales[1].position).toBe('right');
    expect(scales[1].grid.drawOnChartArea).toBe(false);
  });

  it('handles empty/zero data without crashing', () => {
    const { axisFor } = buildScales([ds('empty', [])]);
    expect(axisFor.get('empty')).toBeDefined();
  });
});
