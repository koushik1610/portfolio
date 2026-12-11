/* node --experimental-strip-types components/layouts/detect/alarms.test.mjs */
import assert from "node:assert";
import { TUNED, TRUE_SPOTS, FALSE_ON_HIM, FALSE_ON_PAGE, LETTERS_FROM, letterAt, verdict } from "./alarms.ts";

assert(TRUE_SPOTS.every((s) => s.at > 0 && s.at < TUNED), "every true alarm sounds before the tuned mark");
assert([...FALSE_ON_HIM, ...FALSE_ON_PAGE].every((s) => s.at > TUNED && s.at < 1), "no false alarm at the tuned mark, all of them at full");
assert(LETTERS_FROM > TUNED && letterAt(15, 16) <= 1 && letterAt(0, 1) <= 1, "every letter is on at full");
assert.match(verdict(0, 4), /broken/);
assert.match(verdict(1, 4), /^1 alarm\./);
assert.match(verdict(4, 4), /all of them are true/);
assert.match(verdict(30, 4), /Only 4/);
console.log("alarms: ok");
