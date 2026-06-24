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

/**
 * Convert a #rgb / #rrggbb hex string to an `rgba()` string with the given
 * alpha. Non-hex input is returned unchanged (alpha ignored).
 */
export function hexToRgba(color: string, alpha: number): string {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
