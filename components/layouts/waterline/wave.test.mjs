/* npm test */
import assert from "node:assert";
import { surface, step, splash, still, height, swell } from "./wave.ts";

const s = surface(120);
assert(still(s));
splash(s, 60, 12);
assert(!still(s));
let peak = 0, far = 0;
for (let i = 0; i < 1500; i++) {
  step(s);
  peak = Math.max(peak, ...s.y.map(Math.abs));
  far = Math.max(far, Math.abs(s.y[100]));
}
assert(peak < 80, `a splash stays on the page, reached ${peak}`);
assert(far > 0.5, "the wave travels");
assert(still(s), "the water settles");
splash(s, 0, 5); splash(s, 119, 5);
for (let i = 0; i < 100; i++) step(s);
assert(s.y.every(Number.isFinite), "the edges hold");
s.y[3] = 2; s.y[4] = 6;
assert.equal(height(s, 3.5), 4);
assert(Number.isFinite(height(s, -9)) && Number.isFinite(height(s, 999)));
assert(Math.abs(swell(500, 9)) <= 6);
console.log("wave: ok");
