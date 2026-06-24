/**
 * Default categorical palette + deterministic color assignment by index.
 * Chart-agnostic; used to fill in a series' color when the consumer omits one.
 */
const PALETTE = [
  '#2563eb', // blue
  '#dc2626', // red
  '#16a34a', // green
  '#d97706', // amber
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#db2777', // pink
  '#65a30d', // lime
];

export function colorAt(index: number): string {
  return PALETTE[index % PALETTE.length];
}
