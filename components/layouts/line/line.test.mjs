/* The Line theme registration, frame sets, boards data, stage lengths and
   pure board-projection checks. Run with `npm test`. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { THEME_SLUGS, RETIRED_SLUGS } from "../../../lib/themes.ts";
import { BOARD_DIMENSIONS, boardMatrix3d, boardOpacity, coverPoint, phoneStripIndex } from "./boards.ts";

assert.ok(THEME_SLUGS.includes("line"), "line is a live theme slug");
assert.ok(!RETIRED_SLUGS.includes("line"), "line is not retired");
const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
assert.match(css, /--color-paper-2/, "the tokens define --color-paper-2");

/* Desktop has 245 wide frames; phone has 205 portrait frames. */
const expected = { wide: 245, phone: 205 };
for (const [screen, count] of Object.entries(expected)) {
  const dir = new URL(`../../../public/line/${screen}/`, import.meta.url);
  const frames = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort();
  assert.equal(frames.length, count, `${screen} has ${count} frames`);
  assert.equal(frames[0], "000.webp");
  assert.equal(frames[count - 1], `${String(count - 1).padStart(3, "0")}.webp`);
}

/* boards.json carries one entry per desktop frame across all 5 boards. */
const boards = JSON.parse(readFileSync(new URL("./boards.json", import.meta.url), "utf8"));
assert.equal(boards.boards.length, 5, "boards.json lists 5 boards");
assert.equal(boards.frames.length, expected.wide, "boards.json has one entry per desktop frame");
assert.equal(BOARD_DIMENSIONS.length, 5, "BOARD_DIMENSIONS defines all 5 boards");

/* The component and the stylesheet must agree on the desktop and phone stage lengths. */
const tsx = readFileSync(new URL("./LineHero.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const wideSvh = tsx.match(/WIDE_STEPS_SVH = (\d+)/)?.[1];
const phoneSvh = tsx.match(/PHONE_STEPS_SVH = (\d+)/)?.[1];
assert.ok(wideSvh === "690" && styles.includes("height: 690svh;"), "desktop stage length is 690svh");
assert.ok(phoneSvh === "570" && styles.includes("height: 570svh;"), "phone stage length is 570svh");
assert.ok(!/GateCard|GATE_STOPPED|GATE_MOVING/.test(tsx), "GateCard and its strings are removed");

/* Spot-check coverPoint, boardMatrix3d, and 5-frame boardOpacity. */
const [cx, cy] = coverPoint(0.5, 0.5, 1024, 768);
assert.equal(cx, 512);
assert.equal(cy, 384);
const m = boardMatrix3d([100, 100], [700, 100], [700, 480], [100, 480], 600, 380);
assert.ok(m && m.startsWith("matrix3d("), "boardMatrix3d returns a valid CSS matrix3d");
assert.equal(boardOpacity(boards.frames, 0, 0, 1440, 900), 1, "bulletins starts at full opacity on frame 0");
assert.equal(boardOpacity(boards.frames, 4, 244, 1440, 900), 1, "draft ends at full opacity on frame 244");
assert.equal(boardOpacity(boards.frames, 2, 120, 1440, 900), 1, "analysis keeps its text while the press covers part of it");
assert.match(boards.frames[120][2][8], /^M[-\d LMZ]+Z$/, "a partly covered board carries the outline of its free part");
assert.equal(boards.frames[46][0].length, 8, "a free board carries its corners only");
/* Phone strip rests at 0, 1, 2, 3, 4 on stations and moves monotonically between them. */
assert.equal(phoneStripIndex(0), 0);
assert.equal(phoneStripIndex(36), 0);
assert.equal(phoneStripIndex(72), 1);
assert.equal(phoneStripIndex(108), 2);
assert.equal(phoneStripIndex(144), 3);
assert.equal(phoneStripIndex(168), 3);
assert.equal(phoneStripIndex(204), 4);
assert.ok(phoneStripIndex(54) > 0 && phoneStripIndex(54) < 1, "strip moves between stations");
console.log("line: registration, tokens, frames, boards and stage length pass");
