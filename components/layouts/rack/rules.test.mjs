import test from "node:test";
import assert from "node:assert/strict";
import { CATCH, FLOORS, LINES, ROOF, STOREY, burglarAt, guard } from "./rules.ts";

test("they start on the roof and end at the vault", () => {
  assert.equal(burglarAt(0).y, ROOF);
  assert.equal(burglarAt(FLOORS).y, 0);
  assert.equal(burglarAt(FLOORS + 1).y, 0);
});

test("they are caught at every floor, in its own spot", () => {
  for (let i = 1; i <= FLOORS; i++) {
    const b = burglarAt(i);
    assert.equal(b.caught, 1);
    assert.ok(Math.abs(b.x - CATCH[i - 1]) < 1e-6);
    assert.ok(Math.abs(b.y - (ROOF - i * STOREY)) < 1e-6);
  }
  assert.equal(burglarAt(0).caught, 0);
});

test("they never jump: every step of the scroll is a small move", () => {
  let last = burglarAt(0);
  for (let s = 0; s <= FLOORS; s += 0.005) {
    const b = burglarAt(s);
    assert.ok(Math.hypot(b.x - last.x, b.y - last.y) < 0.8, `jump at ${s}`);
    last = b;
  }
});

test("they only change floors at a hatch", () => {
  for (let s = 0; s <= FLOORS; s += 0.01) { const b = burglarAt(s); const r = Math.abs(b.y / STOREY - Math.round(b.y / STOREY)); if (r > 0.01) assert.ok(b.climb); }
});

test("no amount of talking opens the door", () => {
  for (let n = 0; n <= LINES.length; n++) assert.equal(guard(n, false).open, false);
  assert.equal(guard(LINES.length, false).mood, "won");
});

test("the rule opens it with nothing said", () => {
  assert.equal(guard(0, true).open, true);
});
