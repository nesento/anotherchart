/**
 * Cross-chart types shared by every chart type in the library.
 * Chart-specific types live under src/charts/<type>/types.ts.
 */

/** Epoch milliseconds (number) or any Date.parse-able string. */
export type Timestamp = number | string;

/**
 * Container-level options common to all chart types. Intentionally empty for
 * now; each chart type extends it with its own options.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface BaseChartConfig {}
