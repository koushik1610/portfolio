/* Tests for the line's simulation (./sim.ts). No framework. Run from the repo root:
     node --no-warnings components/layouts/line/sim.test.mjs
   Node 22.18 or later strips the TypeScript types itself. Exits 1 on a failure. */

import assert from "node:assert/strict";
import { BELTS, GAP, MAX_UNITS, START_UNITS, STATIONS, createSim, findBottleneck, setUnits, step, warmSim } from "./sim.ts";

let failed = 0;
const test = (name, fn) => {
  try { fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
};
const ids = (s) => [...s.belts.flat().map((i) => i.id), ...s.stations.flatMap((st) => st.slots.filter((x) => x.item).map((x) => x.item.id))];

test("people are the bottleneck at the start", () => assert.equal(findBottleneck(START_UNITS), "review"));
test("a second reviewer moves the bottleneck to analysis", () => assert.equal(findBottleneck({ triage: 1, analysis: 1, review: 2 }), "analysis"));
test("more analysis then moves it to triage", () => assert.equal(findBottleneck({ triage: 1, analysis: 2, review: 2 }), "triage"));
test("more machines alone never move it off review", () => {
  for (let t = 1; t <= MAX_UNITS; t++) for (let a = 1; a <= MAX_UNITS; a++) assert.equal(findBottleneck({ triage: t, analysis: a, review: 1 }), "review");
});
test("the same units always give the same line", () => assert.deepEqual(warmSim(), warmSim()));
test("a station never goes below one unit or above the maximum", () => {
  const s = createSim();
  setUnits(s, "review", 0); assert.equal(s.stations[2].slots.length, 1);
  setUnits(s, "review", 99); assert.equal(s.stations[2].slots.length, MAX_UNITS);
});
test("items never overlap, overrun a belt or appear twice, with units changing under them", () => {
  const s = createSim();
  for (let i = 0; i < 12000; i++) {
    if (i % 97 === 0) setUnits(s, STATIONS[(i / 97) % 3], 1 + ((i / 97) % MAX_UNITS));
    step(s, i % 7 ? 0.016 : 0.05);
    s.belts.forEach((b, n) => b.forEach((it, k) => {
      assert.ok(it.pos >= 0 && it.pos <= BELTS[n] + 1e-6, `belt ${n} pos ${it.pos}`);
      if (k) assert.ok(b[k - 1].pos >= it.pos, "order");
    }));
    const all = ids(s);
    assert.equal(new Set(all).size, all.length);
  }
  assert.ok(s.finished > 20);
});
test("a full belt is a queue spaced by the gap", () => {
  const b = warmSim().belts[2];
  assert.ok(b.length >= 5);
  for (let k = 1; k < b.length; k++) assert.ok(b[k - 1].pos - b[k].pos >= GAP - 1e-6);
});
process.exit(failed ? 1 : 0);
