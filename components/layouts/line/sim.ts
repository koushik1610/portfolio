/* The line's simulation: a small, deterministic, fixed-step model of an
   accumulating conveyor with three stations. Pure, so it runs in Node
   (sim.test.mjs) and in the page, and the 3D scene only draws what it says.

   The timings are ILLUSTRATIVE. No cycle time for the real pipeline is published,
   so nothing here may be shown as a rate, a duration or a result. The page shows
   each station's state and which one is the bottleneck, and says it is a model. */

export type StationId = "triage" | "analysis" | "review";
export const STATIONS: ReadonlyArray<StationId> = ["triage", "analysis", "review"];
export const MAX_UNITS = 3;
/** Units at each station. Never below 1: the review station in particular does not go away. */
export type Units = Record<StationId, number>;
export const START_UNITS: Units = { triage: 1, analysis: 1, review: 1 };

/** Model seconds one unit spends on one item. Illustrative. */
const CYCLE: Units = { triage: 1.3, analysis: 4, review: 6 };
/** Share of bulletins triage passes on. Illustrative. */
const PASS = 0.5;
const ARRIVAL = 0.7;
export const SPEED = 2.4;
/** Belt lengths in scene units, and the closest two items sit on one. */
export const BELTS = [7, 9, 9, 8] as const;
export const GAP = 1.15;
/** How long an item takes to leave the line for the set-aside tray. */
export const ASIDE_FOR = 1.1;

export interface Item { id: number; pos: number }
export interface Slot { item: Item | null; left: number; done: boolean; busy: number }
export interface Station { id: StationId; slots: Slot[]; state: State }
export type State = "working" | "waiting" | "blocked";
export interface Sim {
  t: number;
  belts: Item[][];
  stations: Station[];
  /** Items triage set aside, still sliding into the tray. */
  aside: { id: number; slot: number; age: number }[];
  finished: number;
  next: number;
  arrive: number;
  seed: number;
}

const slot = (): Slot => ({ item: null, left: 0, done: false, busy: 0 });

export function createSim(units: Units = START_UNITS, seed = 7): Sim {
  return {
    t: 0,
    belts: BELTS.map(() => []),
    stations: STATIONS.map((id) => ({ id, slots: Array.from({ length: units[id] }, slot), state: "waiting" as State })),
    aside: [],
    finished: 0,
    next: 1,
    arrive: 0,
    seed,
  };
}

/** Change how many units a station has. A unit that is removed hands its item back
 *  to the belt in front of it, so nothing disappears. */
export function setUnits(sim: Sim, id: StationId, n: number): void {
  const i = STATIONS.indexOf(id);
  const st = sim.stations[i];
  const want = Math.min(MAX_UNITS, Math.max(1, Math.round(n)));
  while (st.slots.length < want) st.slots.push(slot());
  while (st.slots.length > want) {
    const gone = st.slots.pop()!;
    if (gone.item) {
      gone.item.pos = BELTS[i];
      sim.belts[i].unshift(gone.item);
    }
  }
}

function random(sim: Sim): number {
  /* mulberry32 */
  sim.seed = (sim.seed + 0x6d2b79f5) | 0;
  let x = Math.imul(sim.seed ^ (sim.seed >>> 15), 1 | sim.seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

const hasRoom = (belt: Item[]) => belt.length === 0 || belt[belt.length - 1].pos >= GAP;

export function step(sim: Sim, dt: number): void {
  sim.t += dt;

  /* Belts: index 0 is the item nearest the station. Each moves until it meets the
     end or the item in front, so a full belt is a queue you can see. */
  sim.belts.forEach((belt, b) => {
    let limit: number = BELTS[b];
    for (const it of belt) {
      it.pos = Math.max(it.pos, Math.min(limit, it.pos + SPEED * dt));
      if (it.pos > limit) it.pos = limit;
      limit = Math.max(0, it.pos - GAP);
    }
  });
  const out = sim.belts[BELTS.length - 1];
  while (out.length && out[0].pos >= BELTS[BELTS.length - 1]) { out.shift(); sim.finished++; }

  /* Stations, downstream first, so a belt that just cleared can be used now. */
  for (let s = sim.stations.length - 1; s >= 0; s--) {
    const st = sim.stations[s];
    const inBelt = sim.belts[s];
    const outBelt = sim.belts[s + 1];
    let working = 0;
    let blocked = 0;
    for (let k = 0; k < st.slots.length; k++) {
      const sl = st.slots[k];
      if (sl.item && !sl.done) {
        sl.left -= dt;
        if (sl.left <= 0) {
          if (st.id === "triage" && random(sim) > PASS) {
            sim.aside.push({ id: sl.item.id, slot: k, age: 0 });
            sl.item = null;
          } else sl.done = true;
        }
      }
      if (sl.item && sl.done && hasRoom(outBelt)) {
        outBelt.push({ id: sl.item.id, pos: 0 });
        sl.item = null;
        sl.done = false;
      }
      if (!sl.item && inBelt.length && inBelt[0].pos >= BELTS[s] - 1e-6) {
        sl.item = inBelt.shift()!;
        sl.done = false;
        sl.left = CYCLE[st.id];
      }
      if (sl.item) { if (sl.done) blocked++; else working++; }
      /* Busy is working, or drawing in the next item of a queue that is already there. */
      if (sl.item ? !sl.done : inBelt.length > 0 && inBelt[0].pos >= BELTS[s] - GAP) sl.busy += dt;
    }
    st.state = working ? "working" : blocked ? "blocked" : "waiting";
  }

  for (const a of sim.aside) a.age += dt;
  while (sim.aside.length && sim.aside[0].age >= ASIDE_FOR) sim.aside.shift();

  sim.arrive -= dt;
  if (sim.arrive <= 0 && hasRoom(sim.belts[0])) {
    sim.belts[0].push({ id: sim.next++, pos: 0 });
    sim.arrive = ARRIVAL;
  }
}

/** A line that has already been running, so the first frame is not an empty belt. */
export function warmSim(units: Units = START_UNITS, seconds = 90): Sim {
  const sim = createSim(units);
  for (let i = 0; i < seconds * 20; i++) step(sim, 0.05);
  return sim;
}

/** Runs the same model ahead and reports the station that is working the largest
 *  share of the time: the one everything else waits for. */
export function findBottleneck(units: Units): StationId {
  const sim = warmSim(units, 120);
  for (const st of sim.stations) for (const sl of st.slots) sl.busy = 0;
  for (let i = 0; i < 400 * 20; i++) step(sim, 0.05);
  let best: StationId = "triage";
  let top = -1;
  for (const st of sim.stations) {
    const share = st.slots.reduce((n, sl) => n + sl.busy, 0) / st.slots.length;
    if (share > top) { top = share; best = st.id; }
  }
  return best;
}
