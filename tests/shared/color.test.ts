import { describe, it, expect } from 'vitest';
import { colorAt, hexToRgba } from '../../src/shared/color';

describe('colorAt', () => {
  it('is deterministic and wraps around the palette', () => {
    expect(colorAt(0)).toBe(colorAt(8));
    expect(colorAt(0)).not.toBe(colorAt(1));
  });
});

describe('hexToRgba', () => {
  it('converts #rrggbb', () => {
    expect(hexToRgba('#2563eb', 0.25)).toBe('rgba(37, 99, 235, 0.25)');
  });

  it('expands #rgb shorthand', () => {
    expect(hexToRgba('#abc', 1)).toBe('rgba(170, 187, 204, 1)');
  });

  it('passes non-hex colors through unchanged', () => {
    expect(hexToRgba('red', 0.5)).toBe('red');
  });
});
