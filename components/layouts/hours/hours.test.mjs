import assert from "node:assert/strict";
import { poseAt, standAt, lightAt, between, STAND } from "./travel.ts";

const stops = [
  { at: 100, x: 800, y: 400, r: 0, s: 1 },
  { at: 500, x: 200, y: 450, r: 20, s: 0.5 },
  { at: 900, x: 900, y: 450, r: -15, s: 0.5 },
];
assert.deepEqual(poseAt(stops, 0), stops[0]);
assert.deepEqual(poseAt(stops, 5000), stops[2]);
assert.equal(poseAt(stops, 500).x, 200);
assert.equal(poseAt(stops, 300).x, 500);
assert.equal(poseAt(stops, 700).r, 2.5);

/* The same position gives the same pose, whichever way the page moves. */
const down = [];
for (let y = 0; y <= 1000; y += 25) down.push(poseAt(stops, y));
for (let y = 1000, i = down.length - 1; y >= 0; y -= 25, i--) assert.deepEqual(poseAt(stops, y), down[i]);

assert.deepEqual(standAt(0), { rise: 0, words: 0, tip: 0, fallen: false });
assert.equal(standAt(0.65).rise, 1);
assert.equal(standAt(0.65).words, 1);
assert.equal(standAt(0.65).tip, 0);
assert.equal(standAt(STAND.tipEnd).tip, STAND.tipDegrees);
assert.equal(standAt(STAND.tipEnd).fallen, true);

assert.equal(lightAt(0).part, "day");
assert.equal(lightAt(0.4).part, "evening");
assert.equal(lightAt(1).part, "night");
let last = -1;
for (let p = 0; p <= 1; p += 0.01) {
  const { dusk, night } = lightAt(p);
  assert.ok(dusk + night >= last, `the light only moves towards night: ${p}`);
  last = dusk + night;
}
assert.equal(between(5, 5, 5), 1);

console.log("hours: the fall, the stand and the light match in both scroll directions");
