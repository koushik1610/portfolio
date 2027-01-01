import assert from "node:assert/strict";
import { DOORS, END, HERO_AT, LANDS, REST, ROOM, SPOTS, START, TRAVEL_SVH, clarity, doorway, framesAt, lensOf, moveOf, paceAt, svhAt, swayAt, walkAt, worldAt } from "./walk.ts";

/* The walk goes one way, never stops, and ends where it should. */
assert.equal(walkAt(0), START);
assert.ok(Math.abs(walkAt(1) - END) < 1e-6);
assert.equal(walkAt(-1), START);
for (let s = START; s < END; s += 0.1) assert.ok(paceAt(s) > 3 && paceAt(s) < 90, `pace at ${s}`);
let last = -1;
for (let i = 0; i <= 4000; i++) { const s = walkAt(i / 4000); assert.ok(s > last); last = s; }

/* A 25 px step on a 900 px screen always moves the camera by a visible amount. */
const step = 25 / (9 * TRAVEL_SVH);
for (let p = 0; p + step <= 1; p += step) assert.ok(walkAt(p + step) - walkAt(p) > 0.02);

/* svhAt is the way back from walkAt. */
for (const s of [START, 22.6, 51, 88, END]) assert.ok(Math.abs(walkAt(svhAt(s) / TRAVEL_SVH) - s) < 0.06, `back to ${s}`);

/* Through the middle of every door, with no sideways jump anywhere. */
for (const kind of ["wide", "phone"]) {
  for (const door of DOORS.slice(0, 5)) assert.ok(Math.abs(swayAt(kind, door - 0.5)) < 0.1 && swayAt(kind, door) === swayAt(kind, door) && Math.abs(swayAt(kind, door)) < 1e-9);
  for (let s = START; s < END; s += 0.05) assert.ok(Math.abs(swayAt(kind, s + 0.05) - swayAt(kind, s)) < 0.06);
}
assert.equal(LANDS[worldAt(START)], "water");
assert.equal(LANDS[worldAt(END)], "water");
for (const spot of SPOTS) assert.equal(worldAt(spot.at - REST), worldAt(spot.at), "read in the land it stands in");

/* Words sit exactly where the page put them when they are read, and clear of both ends. */
const path = { size: [1920, 1200], f: 0.75, cx: 0.5, cy: 0.636, s: [0, 10, 20], x: [0, 0, 0] };
for (const [vw, vh, kind] of [[1440, 900, "wide"], [844, 390, "wide"], [393, 760, "phone"]]) {
  const lens = lensOf(vw, vh, path);
  assert.ok(lens.ox <= 0 && lens.oy <= 1e-9 && lens.oy + 1200 * lens.scale >= vh - 1e-6);
  for (const at of [HERO_AT, ...SPOTS.map((x) => x.at)]) {
    const m = moveOf(kind, at, at - REST, lens);
    assert.ok(Math.abs(m.k - 1) < 1e-9 && Math.abs(m.x) < 1e-9 && Math.abs(m.y) < 1e-9);
    assert.equal(clarity(kind, REST), 1);
  }
  assert.equal(clarity(kind, 14), 0);
  assert.equal(clarity(kind, 1), 0);
  /* The doorway opens until it fills the screen. */
  const [l, t, r, b] = doorway(kind, 20, 19.75, lens);
  assert.ok(l <= 0 && t <= 0 && r >= vw && b >= vh, `${vw} at the door ${[l, t, r, b]}`);
}

assert.deepEqual(framesAt([0, 1, 3], 2), { a: 1, b: 2, t: 0.5 });
assert.deepEqual(framesAt([0, 1, 3], 9), { a: 2, b: 2, t: 0 });
assert.ok(ROOM === 20 && TRAVEL_SVH > 900 && TRAVEL_SVH < 1400, String(TRAVEL_SVH));
console.log("threshold: the walk is the same in both directions");
