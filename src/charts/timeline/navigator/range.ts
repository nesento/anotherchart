/**
 * Pure conversions between the navigator's window (0..1 fractions of the full
 * time domain) and absolute timestamps. Kept side-effect-free so it's unit-tested
 * without a DOM — this is the math behind FR-3.3.
 */

export interface TimeDomain {
  min: number;
  max: number;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Window fractions -> [startTs, endTs]. */
export function windowToRange(domain: TimeDomain, leftPct: number, rightPct: number): [number, number] {
  const span = domain.max - domain.min;
  return [domain.min + leftPct * span, domain.min + rightPct * span];
}

/** [startTs, endTs] -> window fractions, clamped to [0,1]. */
export function rangeToWindow(domain: TimeDomain, start: number, end: number): [number, number] {
  const span = domain.max - domain.min || 1;
  return [clamp01((start - domain.min) / span), clamp01((end - domain.min) / span)];
}
