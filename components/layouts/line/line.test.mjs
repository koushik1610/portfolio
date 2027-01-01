/* The Line theme registration: the slug is live and not retired, and the
   tokens carry the second paper token. Run with `npm test`. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { THEME_SLUGS, RETIRED_SLUGS } from "../../../lib/themes.ts";

assert.ok(THEME_SLUGS.includes("line"), "line is a live theme slug");
assert.ok(!RETIRED_SLUGS.includes("line"), "line is not retired");
const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
assert.match(css, /--color-paper-2/, "the tokens define --color-paper-2");

/* A missing frame would leave the picture standing still at that position. */
for (const screen of ["wide", "phone"]) {
  const dir = new URL(`../../../public/line/${screen}/`, import.meta.url);
  const frames = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort();
  assert.equal(frames.length, 205, `${screen} has 205 frames`);
  assert.equal(frames[0], "000.webp");
  assert.equal(frames[204], "204.webp");
}
/* The component and the stylesheet must agree on the length of the walk. */
const tsx = readFileSync(new URL("./LineHero.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const svh = tsx.match(/STEPS_SVH = (\d+)/)?.[1];
assert.ok(svh && styles.includes(`height: ${svh}svh;`), "the stage length matches STEPS_SVH");
console.log("line: registration, tokens, frames and stage length pass");
