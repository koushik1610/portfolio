/* npm test */
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { CROWD, ROUNDS, ROWS, here, turned } from "./crowd.ts";

ROUNDS.forEach((r, i) => {
  assert.equal(CROWD.filter((b) => here(b, i)).length, r.total, `round ${i}: robots on stage`);
  assert.equal(CROWD.filter((b) => turned(b, i)).length, r.turned, `round ${i}: robots turned`);
});
assert(CROWD.every((b) => !ROWS[b.row].gap || Math.abs(b.x - 50) >= ROWS[b.row].gap), "nobody stands behind him");
assert(CROWD.every((b) => b.x > 0 && b.x < 100), "everybody is on stage");

/* The counts are the published ones. */
const profile = readFileSync(new URL("../../../lib/profile.ts", import.meta.url), "utf8");
for (const r of ROUNDS) assert(profile.includes(`${r.turned} of ${r.total}`), `${r.turned} of ${r.total} is not in lib/profile.ts`);
assert(profile.includes("19 rounds"));
console.log("crowd: ok");
