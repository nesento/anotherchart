import { describe, it, expect } from 'vitest';
import { resolveConfig } from '../../../src/charts/timeline/config';

describe('resolveConfig', () => {
  it('applies defaults for an empty config', () => {
    const c = resolveConfig({});
    expect(c.datasets).toEqual([]);
    expect(c.annotations).toEqual([]);
    expect(c.showAnnotations).toBe(true);
    expect(c.navigator.enabled).toBe(false);
    expect(c.toolbar.enabled).toBe(false);
  });

  it('enables the navigator when navigator: true', () => {
    expect(resolveConfig({ navigator: true }).navigator.enabled).toBe(true);
  });

  it('passes through navigator options object', () => {
    const c = resolveConfig({ navigator: { height: 90 } });
    expect(c.navigator.enabled).toBe(true);
    expect(c.navigator.options.height).toBe(90);
  });

  it('toolbar: true defaults toggles on and uses default presets', () => {
    const c = resolveConfig({ toolbar: true });
    expect(c.toolbar.enabled).toBe(true);
    expect(c.toolbar.annotationsToggle).toBe(true);
    expect(c.toolbar.navigatorToggle).toBe(true);
    expect(c.toolbar.usesDefaultPresets).toBe(true);
    expect(c.toolbar.rangePresets).toBeNull();
  });

  it('navigatorToggle implies a navigator exists to toggle', () => {
    expect(resolveConfig({ toolbar: true }).navigator.enabled).toBe(true);
    expect(resolveConfig({ toolbar: { navigatorToggle: false } }).navigator.enabled).toBe(false);
  });

  it('custom range presets are kept and disable default computation', () => {
    const presets = [{ label: '1W', durationMs: 1 }, { label: 'Max' }];
    const c = resolveConfig({ toolbar: { rangePresets: presets } });
    expect(c.toolbar.rangePresets).toBe(presets);
    expect(c.toolbar.usesDefaultPresets).toBe(false);
  });

  it('rangePresets: false hides the range row', () => {
    const c = resolveConfig({ toolbar: { rangePresets: false } });
    expect(c.toolbar.rangePresets).toBeNull();
    expect(c.toolbar.usesDefaultPresets).toBe(false);
  });
});
