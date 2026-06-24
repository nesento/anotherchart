/**
 * Cross-chart types shared by every chart type in the library.
 * Chart-specific types live under src/charts/<type>/types.ts.
 */

/** Epoch milliseconds (number) or any Date.parse-able string. */
export type Timestamp = number | string;

/** Container-level options common to all charts. Extended per chart type. */
export interface BaseChartConfig {
  /** Reserved for future shared options (theme, locale, ...). */
  readonly _?: never;
}
