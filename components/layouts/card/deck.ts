/** Pure deck math helpers for the Card theme. */

export function wrapIndex(index: number, total: number): number {
  return ((index % total) + total) % total;
}

export function clampTilt(dx: number): number {
  return Math.max(-16, Math.min(16, dx * 0.06));
}

export function shouldFlick(dx: number, vx: number): boolean {
  return Math.abs(dx) > 72 || Math.abs(vx) > 0.35;
}
