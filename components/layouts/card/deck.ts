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

export function throwDirection(dx: number, vx: number): 1 | -1 {
  if (Math.abs(dx) > 72) return dx < 0 ? -1 : 1;
  return vx < 0 ? -1 : 1;
}

/** Decide whether a pointer gesture should drag horizontally ("x") or yield to vertical page scroll ("y"). */
export function lockAxis(dx: number, dy: number): "x" | "y" | null {
  if (Math.hypot(dx, dy) < 8) return null;
  return Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
}
