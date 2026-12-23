/* The Hours theme picks its drawing and its ground from the visitor's clock.
   These pin the boundaries, and check that the <head> script agrees with the
   React side at every hour. Run with `npm test`. */
import assert from "node:assert/strict";
import { DAYPARTS, daypartOf, daypartScript } from "../../../lib/daypart.ts";

const expected = {
  0: "night", 1: "night", 5: "night",
  6: "day", 12: "day", 16: "day",
  17: "evening", 20: "evening",
  21: "night", 23: "night",
};
for (const [hour, part] of Object.entries(expected)) {
  assert.equal(daypartOf(Number(hour)), part, `hour ${hour}`);
}

for (const bad of [-1, 24, 6.5, Number.NaN]) {
  assert.throws(() => daypartOf(bad), RangeError, `hour ${bad} must throw`);
}

/* Run the generated script against a stub document at each hour. */
const RealDate = Date;
for (let hour = 0; hour < 24; hour++) {
  const attrs = {};
  const document = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } };
  globalThis.Date = class extends RealDate { getHours() { return hour; } };
  new Function("document", daypartScript())(document);
  assert.equal(attrs["data-daypart"], daypartOf(hour), `script at hour ${hour}`);
}
globalThis.Date = RealDate;

assert.deepEqual(DAYPARTS.map(([id]) => id), ["day", "evening", "night"]);
console.log("hours: daypart boundaries and head script agree at all 24 hours");
