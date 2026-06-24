// Public entry point for the `anotherchart` library.
// Each chart type is exported here; shared types are re-exported for consumers.

// --- Chart types ---
export { TimelineChart } from './charts/timeline/TimelineChart';

// --- Timeline types ---
export type {
  SeriesType,
  DataPoint,
  Dataset,
  Annotation,
  AnnotationPayload,
  NavigatorOptions,
  ToggleButtonOptions,
  RangePreset,
  ToolbarOptions,
  TimelineConfig,
  TimelineEvents,
} from './charts/timeline/types';

// --- Shared types ---
export type { Timestamp, BaseChartConfig } from './core/types';

// Future: export { SankeyChart } from './charts/sankey/SankeyChart';
