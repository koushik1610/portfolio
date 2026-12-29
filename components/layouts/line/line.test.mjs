/* The Line theme registration: the slug is live and not retired, and the
   tokens carry the second paper token. Run with `npm test`. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEME_SLUGS, RETIRED_SLUGS } from "../../../lib/themes.ts";

assert.ok(THEME_SLUGS.includes("line"), "line is a live theme slug");
assert.ok(!RETIRED_SLUGS.includes("line"), "line is not retired");
const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
assert.match(css, /--color-paper-2/, "the tokens define --color-paper-2");
console.log("line: registration and paper-2 token pass");
