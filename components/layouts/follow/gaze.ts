/* Where the head points, apart from WebGL so a test can run it. */

export interface Aim { yaw: number; pitch: number }

const clamp = (n: number, m: number) => Math.min(m, Math.max(-m, n));

/** From the eyes' place on screen to the thing being looked at; -1 to 1 each way.
 *  It saturates, as a neck does: a target far off is no more of a turn. */
export function aimAt(tx: number, ty: number, ex: number, ey: number, w: number, h: number): Aim {
  return { yaw: clamp(Math.tanh((tx - ex) / (w * 0.32)), 1), pitch: clamp(Math.tanh((ty - ey) / (h * 0.45)), 1) };
}

/** Before anyone has moved: a slow look around the room. */
export const idle = (t: number): Aim => ({ yaw: Math.sin(t * 0.55) * 0.7, pitch: Math.sin(t * 0.37 + 1) * 0.3 });

/** Eyes arrive before the head does. */
export function follow(now: Aim, want: Aim, dt: number, speed: number): Aim {
  const k = 1 - Math.exp(-dt * speed);
  return { yaw: now.yaw + (want.yaw - now.yaw) * k, pitch: now.pitch + (want.pitch - now.pitch) * k };
}
