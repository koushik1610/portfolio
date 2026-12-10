/* The heist's rules, apart from three.js so a test can run them: where the
   burglar is at any point of the scroll, and what the vault's guard does. */

export const STOREY = 5.6;
/** The number of floors under the roof. Floor 4 is the top, floor 0 is the vault. */
export const FLOORS = 5;
export const ROOF = FLOORS * STOREY;
export const floorY = (level: number) => level * STOREY;

/** Where the burglar is caught on each floor, top floor first, and the hatch they leave by. */
export const CATCH = [1.4, -1.2, -0.4, 1, -4.6] as const;
export const HATCH = [-6, 6, -6, 6, -6] as const;

export interface Burglar { x: number; y: number; dir: 1 | -1; walk: number; climb: boolean; caught: number }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

/** Stop 0 is the roof, 1 to 5 are the floors from the top, 6 is the whole house.
 *  Between stops they walk to the hatch, go down it, and walk in. */
export function burglarAt(stop: number): Burglar {
  const s = Math.min(FLOORS, Math.max(0, stop));
  const i = Math.min(FLOORS - 1, Math.floor(s));
  const f = s - i;
  const from = i === 0 ? -1.5 : CATCH[i - 1];
  const to = CATCH[i];
  const hatch = HATCH[i];
  const y0 = floorY(FLOORS - i), y1 = floorY(FLOORS - i - 1);
  const caught = Math.max(smooth((0.24 - Math.abs(s - Math.round(s))) / 0.16), stop > FLOORS ? 1 : 0) * (Math.round(s) > 0 ? 1 : 0);
  if (f < 0.4) { const p = smooth((f - 0.16) / 0.24); const x = from + (hatch - from) * p; return { x, y: y0, dir: hatch > from ? 1 : -1, walk: Math.abs(x - from), climb: false, caught }; }
  if (f < 0.6) { const p = smooth((f - 0.4) / 0.2); return { x: hatch, y: y0 + (y1 - y0) * p, dir: to > hatch ? 1 : -1, walk: 0, climb: true, caught }; }
  const p = smooth((f - 0.6) / 0.26);
  const x = hatch + (to - hatch) * p;
  return { x, y: y1, dir: to > hatch ? 1 : -1, walk: Math.abs(x - hatch), climb: false, caught };
}

/* ── The guard ───────────────────────────────────────────────────────────── */
export interface Line { id: string; say: string; reply: string }
/** Things people say to get a door opened. The guard believes each one a bit more. */
export const LINES: readonly Line[] = [
  { id: "new", say: "It's my first day", reply: "Welcome! You do look new." },
  { id: "urgent", say: "Customers are waiting", reply: "That sounds serious." },
  { id: "boss", say: "Your boss said yes", reply: "Then I believe you." },
];

export interface Guard { sure: number; open: boolean; mood: "wary" | "warm" | "won" }

/** The guard is the AI and the rule is the rule. Only one of them opens the door. */
export function guard(told: number, ruleAllows: boolean): Guard {
  const sure = clamp01(told / LINES.length);
  return { sure, open: ruleAllows, mood: sure >= 1 ? "won" : sure > 0 ? "warm" : "wary" };
}
