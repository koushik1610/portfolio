import assert from "node:assert/strict";
import { buildSheet, flowAt, roundOut, safeXAt, settleOffset, stateAt } from "./sheet.ts";

const mid = (b) => (b.top + b.bottom) / 2;

function assertClearOfBoxes(plan, boxes, minPad, label) {
  for (const pt of plan.edge) {
    if (pt.y <= plan.edge[18].y) continue; // first-screen curve above proof strip
    for (const box of boxes) {
      if (pt.y >= box.top && pt.y <= box.bottom) {
        const minAllowed = Math.min(plan.width, box.right + minPad);
        assert.ok(
          pt.x + 1e-6 >= minAllowed,
          `${label}: sheet at y=${pt.y.toFixed(1)} (x=${pt.x.toFixed(1)}) enters ${minPad}px margin of box right=${box.right} (${box.top}..${box.bottom})`,
        );
      }
    }
    assert.ok(pt.x >= 0 && pt.x <= plan.width, `${label}: x in [0, width]`);
  }
  for (let i = 1; i < plan.edge.length; i++) {
    assert.ok(plan.edge[i].y >= plan.edge[i - 1].y, `${label}: edge only moves down the page`);
  }
  assert.match(plan.clipPath, /^polygon\(/, `${label}: builds CSS polygon clip-path`);
}

function minXInRange(plan, top, bottom) {
  const pts = plan.edge.filter((p) => p.y >= top && p.y <= bottom);
  return Math.min(...pts.map((p) => p.x));
}

/* ── Desktop 1440: swells beside work intro, decision, career heading and contact;
   narrows to a ribbon beside project cards; clear of every box by >= 24px. ──── */
{
  const width = 1440;
  const height = 6240;
  const viewport = 900;
  const workHead = { top: 1028, bottom: 1196, left: 100, right: 631 };
  const workP = { top: 1212, bottom: 1282, left: 100, right: 829 };
  const tileRows = [
    { top: 1322, bottom: 1775, left: 100, right: 1340 },
    { top: 1799, bottom: 2454, left: 100, right: 1340 },
    { top: 2478, bottom: 3132, left: 100, right: 1340 },
    { top: 3156, bottom: 3811, left: 100, right: 1340 },
  ];
  const decisionHead = { top: 3939, bottom: 4051, left: 100, right: 511 };
  const decisionRows = [
    { top: 4091, bottom: 4193, left: 100, right: 1095 },
    { top: 4193, bottom: 4294, left: 100, right: 1131 },
    { top: 4294, bottom: 4396, left: 100, right: 1126 },
  ];
  const careerHead = { top: 4524, bottom: 4580, left: 100, right: 250 };
  const careerRows = [
    { top: 4620, bottom: 4809, left: 100, right: 1083 },
    { top: 4809, bottom: 4972, left: 100, right: 1104 },
    { top: 4972, bottom: 5135, left: 100, right: 1118 },
    { top: 5135, bottom: 5298, left: 100, right: 1083 },
  ];
  const contactKids = [
    { top: 5426, bottom: 5595, left: 100, right: 618 },
    { top: 5619, bottom: 5671, left: 100, right: 406 },
    { top: 5695, bottom: 5827, left: 100, right: 442 },
    { top: 5851, bottom: 5895, left: 100, right: 197 },
    { top: 5919, bottom: 6063, left: 100, right: 573 },
    { top: 6087, bottom: 6174, left: 100, right: 315 },
  ];
  const contact = { top: 5426, bottom: 6174, left: 100, right: 1340 };
  const obstacles = [workHead, workP, ...tileRows, decisionHead, ...decisionRows, careerHead, ...careerRows, ...contactKids];
  const settle = [...tileRows, ...decisionRows, ...careerRows, contact];

  const desktop = buildSheet({
    width,
    height,
    viewport,
    heroBottom: 900,
    proofBottom: 900,
    obstacles,
    tileRows,
    swells: { workHead, workP, decisionHead, decisionRows, careerHead, careerRows, contact, contactKids },
    settle,
  });

  assert.equal(desktop.phone, false);
  assert.equal(desktop.pad, 24);
  assertClearOfBoxes(desktop, obstacles, 24, "desktop-1440");

  const workSwellX = minXInRange(desktop, workHead.top, workHead.bottom);
  const ribbonX = minXInRange(desktop, tileRows[1].top, tileRows[2].bottom);
  const decSwellX = minXInRange(desktop, decisionHead.top, decisionHead.bottom);
  const carSwellX = minXInRange(desktop, careerHead.top, careerHead.bottom);
  const contactSwellX = minXInRange(desktop, contact.top, height);

  assert.ok(workSwellX < ribbonX - 200, "swells wide beside AI can draft the work");
  assert.ok(ribbonX >= 1364 && ribbonX < width, "narrows to a ribbon in the right margin beside project rows");
  assert.ok(decSwellX < ribbonX - 200, "swells wide beside decision");
  assert.ok(carSwellX < ribbonX - 200, "swells wide beside career heading");
  assert.ok(contactSwellX < workSwellX, "contact swell is the largest since the first screen");

  /* Scroll state parity at 20 stops down and up, and all blocks settled at maxScroll. */
  const stopCount = 20;
  const maxScroll = height - viewport;
  const down = [];
  for (let i = 0; i < stopCount; i++) down.push(stateAt(desktop, (maxScroll * i) / (stopCount - 1)));
  const up = [];
  for (let i = stopCount - 1; i >= 0; i--) up.push(stateAt(desktop, (maxScroll * i) / (stopCount - 1)));
  up.reverse();
  assert.deepEqual(down, up, "20 scroll positions give the same state going down and coming up");

  const atEnd = stateAt(desktop, maxScroll);
  assert.ok(atEnd.rows.every((r) => r === 0), "every block including contact is at rest at the end of the page");
  assert.equal(settleOffset(mid(tileRows[0]) - viewport / 2, tileRows[0], viewport, 26, maxScroll), 0);
  assert.equal(settleOffset(tileRows[0].top - viewport, tileRows[0], viewport, 26, maxScroll), 26);
}

/* ── Tablet / landscape 768: clear of every measured box by >= 24px. ──────── */
{
  const width = 768;
  const height = 5880;
  const viewport = 1024;
  const workHead = { top: 1120, bottom: 1242, left: 44, right: 412 };
  const workP = { top: 1258, bottom: 1320, left: 44, right: 679 };
  const tileRows = [
    { top: 1360, bottom: 1774, left: 44, right: 724 },
    { top: 1798, bottom: 2376, left: 44, right: 724 },
    { top: 2400, bottom: 2951, left: 44, right: 724 },
    { top: 2975, bottom: 3527, left: 44, right: 724 },
  ];
  const decisionHead = { top: 3623, bottom: 3704, left: 44, right: 325 };
  const decisionRows = [
    { top: 3744, bottom: 3872, left: 44, right: 724 },
    { top: 3872, bottom: 4000, left: 44, right: 710 },
  ];
  const careerHead = { top: 4224, bottom: 4265, left: 44, right: 137 };
  const careerRows = [
    { top: 4305, bottom: 4491, left: 44, right: 720 },
    { top: 4491, bottom: 4677, left: 44, right: 715 },
  ];
  const contactKids = [
    { top: 5119, bottom: 5241, left: 44, right: 403 },
    { top: 5565, bottom: 5706, left: 44, right: 501 },
    { top: 5730, bottom: 5817, left: 44, right: 243 },
  ];
  const contact = { top: 5119, bottom: 5817, left: 44, right: 724 };
  const obstacles = [workHead, workP, ...tileRows, decisionHead, ...decisionRows, careerHead, ...careerRows, ...contactKids];

  const tablet = buildSheet({
    width,
    height,
    viewport,
    heroBottom: 1024,
    proofBottom: 1024,
    obstacles,
    tileRows,
    swells: { workHead, workP, decisionHead, decisionRows, careerHead, careerRows, contact, contactKids },
    settle: [...tileRows, contact],
  });

  assert.equal(tablet.phone, false);
  assertClearOfBoxes(tablet, obstacles, 24, "tablet-768");
  assert.ok(minXInRange(tablet, careerHead.top, careerHead.bottom) < 550, "tablet swells beside career heading");
  assert.ok(minXInRange(tablet, tileRows[1].top, tileRows[2].bottom) > 747.9, "tablet ribbon clears cards by 24px");
}

/* ── Phone 390: swells in gaps between sections, sliver beside cards,
   fills lower right at contact, clear of every measured box by >= 12px. ───── */
{
  const width = 390;
  const height = 8050;
  const viewport = 844;
  const proofBottom = 844;
  const workHead = { top: 979, bottom: 1076, left: 16, right: 334 };
  const workP = { top: 1092, bottom: 1208, left: 16, right: 338 };
  const tileRows = [];
  for (let i = 0; i < 7; i++) {
    const top = 1248 + i * 560;
    tileRows.push({ top, bottom: top + 536, left: 16, right: 374 });
  }
  const decisionHead = { top: 5280, bottom: 5345, left: 16, right: 259 };
  const decisionRows = [
    { top: 5385, bottom: 5555, left: 16, right: 365 },
    { top: 5555, bottom: 5725, left: 16, right: 367 },
  ];
  const careerHead = { top: 5860, bottom: 5892, left: 16, right: 109 };
  const careerRows = [
    { top: 5932, bottom: 6186, left: 16, right: 353 },
    { top: 6186, bottom: 6440, left: 16, right: 361 },
  ];
  const contactKids = [
    { top: 7160, bottom: 7256, left: 16, right: 321 },
    { top: 7360, bottom: 7490, left: 16, right: 364 },
    { top: 7514, bottom: 7558, left: 16, right: 119 },
    { top: 7582, bottom: 7740, left: 16, right: 330 },
    { top: 7790, bottom: 7877, left: 16, right: 237 },
  ];
  const contact = { top: 7160, bottom: 7915, left: 16, right: 374 };
  const obstacles = [workHead, workP, ...tileRows, decisionHead, ...decisionRows, careerHead, ...careerRows, ...contactKids];

  const phone = buildSheet({
    width,
    height,
    viewport,
    heroBottom: 844,
    proofBottom,
    obstacles,
    tileRows,
    swells: { workHead, workP, decisionHead, decisionRows, careerHead, careerRows, contact, contactKids },
    settle: [...tileRows, ...decisionRows, ...careerRows, contact],
  });

  assert.equal(phone.phone, true);
  assert.equal(phone.pad, 12);
  assertClearOfBoxes(phone, obstacles, 12, "phone-390");

  assert.ok(minXInRange(phone, proofBottom + 10, workHead.top - 10) < 260, "phone swells into gap above work");
assert.ok(minXInRange(phone, tileRows[2].top, tileRows[4].bottom) > 385.9, "phone is only a sliver beside cards");
  assert.ok(minXInRange(phone, tileRows[6].bottom, decisionHead.top) < 260, "phone swells into gap above decision");
  assert.ok(minXInRange(phone, decisionRows[1].bottom, careerHead.bottom) < 260, "phone swells into gap above career");
  assert.ok(minXInRange(phone, 7800, height) < 260, "phone fills the empty lower right at contact");
  assert.equal(safeXAt(tileRows[0].top + 40, obstacles, 12, 8, width), 386);
  assert.ok(stateAt(phone, height - viewport).rows.every((r) => r === 0), "phone contact settles by page end");
}

/* ── Shader flow function used by both test and shader.ts. ───────────────── */
assert.equal(flowAt(0, 900), 0);
assert.equal(flowAt(900, 900), 1);
assert.equal(flowAt(450, 900), 0.5);

/* Rounding never moves the edge into the text, and it leaves no corner. */
{
  const steps = Array.from({ length: 120 }, (_, i) => (i % 20 < 8 ? 1100 : 760));
  const out = roundOut(steps, 6);
  out.forEach((v, i) => assert.ok(v + 1e-9 >= steps[i], `rounded edge stays clear at sample ${i}`));
  for (let i = 1; i < out.length; i++) assert.ok(Math.abs(out[i] - out[i - 1]) < 340 / 4, "no step larger than a quarter of the jump");
}

console.log("marble: continuous sheet clearance, swells, settle and flow pass");
