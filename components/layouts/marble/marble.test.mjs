import assert from "node:assert/strict";
import { buildVein, flowAt, sampleVein, settleOffset, stateAt, strokeAt, veinPath } from "./vein.ts";

const mid = (b) => (b.top + b.bottom) / 2;

/* ── Desktop: the vein leaves the hero, passes the open right side of every
   project row, then the decision, the career and the contact. ────────────── */
const width = 1440;
const height = 5400;
const viewport = 900;
const contentRight = 1340;
const blocks = [
  { id: "row-0", top: 1180, bottom: 1600, left: 100, right: contentRight },
  { id: "row-1", top: 1624, bottom: 1980, left: 100, right: contentRight },
  { id: "row-2", top: 2004, bottom: 2360, left: 100, right: contentRight },
  { id: "row-3", top: 2384, bottom: 2740, left: 100, right: contentRight },
  { id: "decision", top: 3100, bottom: 3420, left: 100, right: contentRight },
  { id: "career", top: 3780, bottom: 4420, left: 100, right: contentRight },
  { id: "contact", top: 4840, bottom: 5260, left: 100, right: contentRight },
];
const desktop = buildVein({ width, height, viewport, heroBottom: 900, blocks, settle: blocks });

assert.equal(desktop.phone, false);
assert.equal(desktop.anchors.length, blocks.length, "one anchor per measured row and section");
assert.equal(desktop.points[0].y < blocks[0].top, true, "the vein starts in the hero edge");
assert.equal(desktop.points[desktop.points.length - 1].y > blocks[blocks.length - 1].bottom, true, "the vein runs past the contact");
for (const b of blocks) {
  const anchor = desktop.anchors.find((a) => Math.abs(a.y - mid(b)) < 0.001);
  assert.ok(anchor, `anchor at the middle of ${b.id}`);
  assert.ok(anchor.x > contentRight + desktop.stroke / 2, `${b.id}: open side of the row, clear of the text`);
  assert.ok(anchor.x < width - desktop.stroke / 2, `${b.id}: inside the page`);
  assert.ok(desktop.points.some((p) => p.x === anchor.x && p.y === anchor.y), `${b.id}: route passes through its measured point`);
}
const desktopSamples = sampleVein(desktop.points);
assert.ok(desktopSamples.length > desktop.points.length * 4);
for (const p of desktopSamples) {
  assert.ok(p.x - desktop.stroke / 2 > contentRight + 1, `vein clear of the content at y ${p.y}`);
  assert.ok(p.x + desktop.stroke / 2 < width, `vein inside the right edge at y ${p.y}`);
  assert.ok(p.y >= 0 && p.y <= height);
}
for (let i = 1; i < desktopSamples.length; i++) assert.ok(desktopSamples[i].y >= desktopSamples[i - 1].y - 1e-9, "route only moves down the page");
const desktopXs = desktop.points.map((p) => p.x);
assert.ok(Math.max(...desktopXs) - Math.min(...desktopXs) >= 20, "desktop vein bends across the open right side");
assert.match(veinPath(desktop.points), /^M .* C /, "route is a cubic path");

/* ── Phone: the same vein stays in the edge gutter and bends in the gaps
   between rows; every point of it is clear of the text. ─────────────────── */
const phoneWidth = 390;
const phoneRight = phoneWidth - 16;
const phoneBoxes = [];
for (let i = 0; i < 12; i++) {
  const top = 1100 + i * 374;
  phoneBoxes.push({ top, bottom: top + 350, left: 16, right: phoneRight }); // 24px gap between rows
}
const phoneBlocks = [
  { id: "row-0", ...phoneBoxes[0] },
  { id: "row-1", ...phoneBoxes[1] },
  { id: "row-2", ...phoneBoxes[2] },
  { id: "row-3", ...phoneBoxes[3] },
  { id: "decision", top: 2700, bottom: 3100, left: 16, right: phoneRight },
  { id: "career", top: 3600, bottom: 4400, left: 16, right: phoneRight },
  { id: "contact", top: 5000, bottom: 5700, left: 16, right: phoneRight },
];
const phone = buildVein({
  width: phoneWidth,
  height: 6400,
  viewport: 844,
  heroBottom: 844,
  blocks: phoneBlocks,
  settle: [...phoneBoxes, { top: 2700, bottom: 3100, left: 16, right: phoneRight }, { top: 3600, bottom: 4400, left: 16, right: phoneRight }, { top: 5000, bottom: 5700, left: 16, right: phoneRight }],
});
assert.equal(phone.phone, true);
assert.equal(phone.stroke, strokeAt(phoneWidth));
assert.ok(phone.anchors.length >= 10, "gap anchors between measured rows");
for (const a of phone.anchors) {
  assert.ok(a.y > 844 && a.y < 6400);
  assert.ok(a.x > phoneRight + phone.stroke / 2, "gap bend stays outside the content box");
  assert.ok(a.x < phoneWidth - phone.stroke / 2, "gap bend stays inside the right edge");
  assert.ok(phone.points.some((p) => p.x === a.x && p.y === a.y), "gap point is on the route");
}
const phoneSamples = sampleVein(phone.points);
for (const p of phoneSamples) {
  assert.ok(p.x - phone.stroke / 2 > phoneRight + 1, `phone vein clear of all text at y ${p.y}`);
  assert.ok(p.x + phone.stroke / 2 < phoneWidth, "phone vein stays inside the edge");
}
const phoneXs = phone.points.map((p) => p.x);
assert.ok(Math.max(...phoneXs) - Math.min(...phoneXs) >= 2, "phone vein bends in the gaps instead of collapsing to a straight line");
const gapYs = phone.anchors.map((a) => a.y);
const rowYs = phoneBoxes.map(mid);
assert.ok(gapYs.some((y) => y > phoneBoxes[0].bottom && y < phoneBoxes[1].top), "a gap anchor sits between two rows");
assert.ok(phone.anchors.some((a) => rowYs.some((y) => Math.abs(a.y - y) < 6 || a.y < y)), "gap anchors follow the row order");

/* ── The scroll state is a pure function: down and up agree at 20 stops. ──── */
const stopCount = 20;
const maxScroll = height - viewport;
const down = [];
for (let i = 0; i < stopCount; i++) down.push(stateAt(desktop, (maxScroll * i) / (stopCount - 1)));
const up = [];
for (let i = stopCount - 1; i >= 0; i--) up.push(stateAt(desktop, (maxScroll * i) / (stopCount - 1)));
up.reverse();
assert.deepEqual(down, up, "20 scroll positions give the same state going down and coming up");
assert.deepEqual(stateAt(desktop, 1234), stateAt(desktop, 1234), "same position, same state");
for (let i = 1; i < down.length; i++) assert.ok(down[i].bandTop >= down[i - 1].bandTop, "the bright band only moves down with scroll");

/* A row settles from 26px below its place to 0 exactly as its centre reaches
   the middle of the screen. */
const row = blocks[0];
const middleScroll = mid(row) - viewport / 2;
const rowStart = row.top - viewport * 0.92;
assert.equal(settleOffset(middleScroll, row, viewport, 26), 0, "settled when the row reaches the middle");
assert.equal(settleOffset(rowStart - 100, row, viewport, 26), 26, "waits 26px below before it enters");
assert.equal(stateAt(desktop, middleScroll).rows[0], 0);
const settles = [];
for (let y = rowStart; y <= middleScroll; y += 25) settles.push(stateAt(desktop, y).rows[0]);
for (let i = 1; i < settles.length; i++) assert.ok(settles[i] <= settles[i - 1] + 1e-9, "offset closes as the row approaches the middle");
assert.equal(settleOffset(mid(phone.settle[0]) - phone.viewport / 2, phone.settle[0], phone.viewport, 16), 0, "phone row settles at the middle");
assert.equal(settleOffset(phone.settle[0].top - phone.viewport, phone.settle[0], phone.viewport, 16), 16, "phone row waits 16px below");

/* The shader flow is the scroll offset divided by one viewport. */
assert.equal(flowAt(0, 900), 0);
assert.equal(flowAt(900, 900), 1);
assert.equal(flowAt(450, 900), 0.5);

console.log("marble: vein, row settle and scroll state match in both directions");
