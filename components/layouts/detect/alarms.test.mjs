/* npm test */
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { TUNED, TRUE_ALARMS, FALSE_ON_HIM, FALSE_ON_PAGE, LETTERS_FROM, letterAt, loudness, quietness, verdict } from "./alarms.ts";

assert(TRUE_ALARMS.every((s) => s.at > 0 && s.at < TUNED), "every true alarm sounds before the mark");
assert([...FALSE_ON_HIM, ...FALSE_ON_PAGE].every((s) => s.at > TUNED && s.at < 1), "no false alarm at the mark, all of them at full");
assert(LETTERS_FROM > TUNED && letterAt(15, 16) <= 1 && letterAt(0, 1) <= 1, "every letter is on at full");
assert.deepEqual([loudness(TUNED), quietness(TUNED), loudness(1), quietness(0)], [0, 0, 1, 1]);
assert.match(verdict(0, 4), /broken/);
assert.match(verdict(1, 4), /^1 alarm\./);
assert.match(verdict(4, 4), /all of them are true/);
assert.match(verdict(30, 4), /Only 4/);

/* The page alarms find their targets by class, and some classes belong to shared
   files. A rename there must fail here. */
const root = new URL("../../..", import.meta.url);
const sources = ["components/layouts/detect/DetectHero.tsx", "components/layouts/_shared/ThemePrimitives.tsx", "components/SiteControls.tsx"]
  .map((f) => readFileSync(new URL(f, root.href.endsWith("/") ? root : `${root.href}/`), "utf8")).join("\n");
for (const { find } of FALSE_ON_PAGE) assert(sources.includes(find.slice(1)), `no element carries ${find}`);
console.log("alarms: ok");
