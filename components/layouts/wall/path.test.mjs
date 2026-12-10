import test from "node:test";
import assert from "node:assert/strict";
import { SHOWS, END, GATES, camZ, gateOpen, gateZ, personAhead, pull } from "./path.ts";

test("at each project's stop only its own screen is off the wall", () => {
  for (let s = 1; s <= SHOWS; s++) for (let i = 1; i <= SHOWS; i++) assert.equal(pull(i, s), i === s ? 1 : 0);
});
test("the hero and the end hold no screen", () => {
  for (let i = 1; i <= SHOWS; i++) { assert.equal(pull(i, 0), 0); assert.equal(pull(i, END), 0); }
});
test("the camera only ever flies forward, with no jump", () => {
  let last = camZ(0);
  for (let s = 0; s <= END; s += 0.02) { const z = camZ(s); assert.ok(z <= last + 1e-9 && last - z < 0.4); last = z; }
});
test("the person starts close, recedes, and is close again at the end", () => {
  assert.equal(personAhead(0), 12);
  assert.ok(personAhead(4) > 40);
  assert.equal(personAhead(END), 12);
});
test("a gate is shut a stop ahead, and fully open before the camera reaches it", () => {
  for (let i = 1; i <= GATES; i++) {
    assert.equal(gateOpen(i, i - 1), 0);
    for (let s = 0; s <= END; s += 0.02) if (camZ(s) - gateZ(i) < 5) assert.equal(gateOpen(i, s), 1);
  }
});
