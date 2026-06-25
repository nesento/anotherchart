import type {
  Annotation,
  AnnotationPayload,
  Dataset,
  NavigatorOptions,
  RangePreset,
  TimelineConfig,
  ToggleButtonOptions,
  ToolbarOptions,
} from './types';

/**
 * The public {@link TimelineConfig} flattened into plain, fully-resolved values
 * so the facade constructor has no `boolean | object | undefined` branching to
 * untangle. Pure and side-effect-free, so it's unit-tested in isolation.
 */
export interface ResolvedConfig {
  datasets: Dataset[];
  annotations: Annotation[];
  showAnnotations: boolean;
  maxTimeTicks: number | undefined;
  xLabelBackground: boolean | string | undefined;
  onMarkerActive: ((marker: AnnotationPayload) => void) | undefined;
  navigator: {
    enabled: boolean;
    options: NavigatorOptions;
  };
  toolbar: {
    enabled: boolean;
    annotationsToggle: boolean | ToggleButtonOptions;
    navigatorToggle: boolean | ToggleButtonOptions;
    /** Explicit custom presets, or null when the range row is hidden. */
    rangePresets: RangePreset[] | null;
    /** True when presets should be derived from the data span. */
    usesDefaultPresets: boolean;
  };
}

export function resolveConfig(config: TimelineConfig): ResolvedConfig {
  const toolbarEnabled = !!config.toolbar;
  const toolbarOpts: ToolbarOptions = typeof config.toolbar === 'object' ? config.toolbar : {};

  const annotationsToggle = toolbarOpts.annotationsToggle ?? true;
  const navigatorToggle = toolbarOpts.navigatorToggle ?? true;

  // The range-selector toggle implies a navigator exists to toggle.
  const navToggleEnabled = toolbarEnabled && navigatorToggle !== false;
  const navigatorEnabled = !!config.navigator || navToggleEnabled;

  const rangeHidden = toolbarOpts.rangePresets === false;
  const customPresets = Array.isArray(toolbarOpts.rangePresets) ? toolbarOpts.rangePresets : null;

  return {
    datasets: config.datasets ?? [],
    annotations: config.annotations ?? [],
    showAnnotations: config.showAnnotations ?? true,
    maxTimeTicks: config.maxTimeTicks,
    xLabelBackground: config.xLabelBackground,
    onMarkerActive: config.onMarkerActive,
    navigator: {
      enabled: navigatorEnabled,
      options: typeof config.navigator === 'object' ? config.navigator : {},
    },
    toolbar: {
      enabled: toolbarEnabled,
      annotationsToggle,
      navigatorToggle,
      rangePresets: rangeHidden ? null : customPresets,
      usesDefaultPresets: !rangeHidden && customPresets === null,
    },
  };
}
