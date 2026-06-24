import type { RangePreset } from '../types';

const DAY = 24 * 60 * 60 * 1000;

// Standard "last N" ladder, smallest to largest.
const LADDER: Array<{ label: string; ms: number }> = [
  { label: '1D', ms: DAY },
  { label: '1W', ms: 7 * DAY },
  { label: '1M', ms: 30 * DAY },
  { label: '3M', ms: 90 * DAY },
  { label: '6M', ms: 182 * DAY },
  { label: '1Y', ms: 365 * DAY },
  { label: '5Y', ms: 5 * 365 * DAY },
];

/**
 * Intelligent default range buttons for a given data span (request 2). Includes
 * every ladder entry shorter than the span (so the button actually zooms), and
 * always ends with "Max" (the full range). For a tiny span you just get "Max".
 */
export function defaultRangePresets(spanMs: number): RangePreset[] {
  const presets: RangePreset[] = LADDER.filter((p) => p.ms < spanMs).map((p) => ({
    label: p.label,
    durationMs: p.ms,
  }));
  presets.push({ label: 'Max' }); // full range — always present
  return presets;
}
