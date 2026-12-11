/* The surface of the water: a row of springs, each pulled by its neighbours.
   Pure, so a test can run it. */

export interface Surface { y: Float32Array; v: Float32Array }

export const surface = (n: number): Surface => ({ y: new Float32Array(n), v: new Float32Array(n) });

const PULL = 0.014, SPREAD = 0.2, CALM = 0.982;

/** One sixtieth of a second. */
export function step(s: Surface): void {
  const n = s.y.length;
  for (let i = 0; i < n; i++) {
    const left = s.y[Math.max(0, i - 1)], right = s.y[Math.min(n - 1, i + 1)];
    s.v[i] = (s.v[i] - s.y[i] * PULL + (left + right - 2 * s.y[i]) * SPREAD) * CALM;
  }
  for (let i = 0; i < n; i++) s.y[i] += s.v[i];
}

/** Something hits the water at index `at`, with `force` downward. */
export function splash(s: Surface, at: number, force: number, reach = 5): void {
  for (let i = -reach * 2; i <= reach * 2; i++) {
    const k = Math.round(at) + i;
    if (k >= 0 && k < s.y.length) s.v[k] += force * Math.exp(-(i * i) / (reach * reach));
  }
}

/** Whether it has settled. The test uses it: on the page a slow swell never stops. */
export const still = (s: Surface): boolean => s.y.every((y, i) => Math.abs(y) < 0.05 && Math.abs(s.v[i]) < 0.05);
