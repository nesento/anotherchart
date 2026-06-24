import type { Timestamp } from '../core/types';

/**
 * Normalize any accepted timestamp (epoch ms number or ISO/parsable string)
 * to epoch milliseconds. Chart-agnostic — shared by every chart type.
 */
export function toEpochMs(ts: Timestamp): number {
  if (typeof ts === 'number') return ts;
  const ms = Date.parse(ts);
  if (Number.isNaN(ms)) {
    throw new Error(`AnotherChart: unparseable timestamp "${ts}"`);
  }
  return ms;
}
