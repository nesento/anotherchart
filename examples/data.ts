import type { DataPoint } from '../src/index';

export const DAY = 86_400_000;

// Deterministic PRNG so the demos are reproducible across reloads.
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** A gentle random-walk series — realistic-looking demo data. */
export function walk(opts: {
  start: string;
  days: number;
  base: number;
  vol: number;
  step?: number;
  seed?: number;
}): DataPoint[] {
  const { start, days, base, vol, step = DAY, seed = 1 } = opts;
  const rng = makeRng(seed);
  const t0 = Date.parse(start);
  let v = base;
  const out: DataPoint[] = [];
  for (let i = 0; i < days; i++) {
    v += (rng() - 0.5) * vol;
    if (v < 0) v = -v; // keep it positive
    out.push({ timestamp: t0 + i * step, value: Math.round(v) });
  }
  return out;
}
