/* npm test */
import assert from "node:assert";
import { PINS, CATCH, target, isSet, isOpen, settle } from "./pins.ts";

for (const p of PINS) {
  const t = target(p);
  assert(t > CATCH * 2 && t < 100 - CATCH, `pin ${p} can be picked, and not by accident: ${t}`);
  assert(isSet(p, t) && !isSet(p, 0) && !isSet(p, 100));
  assert.equal(settle(p, t + CATCH - 1), t);
  assert.equal(settle(p, 0), 0);
  /* The arrow keys move by 5, so every pin must be reachable from 0. */
  assert(Array.from({ length: 21 }, (_, i) => i * 5).some((v) => isSet(p, v)), `pin ${p} by keyboard`);
}
assert(!isOpen(PINS.map(() => 0)) && isOpen(PINS.map(target)));
console.log("pins: ok");
