/* ─────────────────────────────────────────────────────────────────────────────
   MARBLE: THE CONTINUOUS SHEET AND ROW SETTLE AS A FUNCTION OF SCROLL POSITION.

   The page is measured once. One marbled sheet sweeps across the top right of
   the first screen, continues behind and past the figures strip with no cut,
   swells into the empty right side beside the work intro, the decision, the
   career heading and the contact, and narrows to a right-margin ribbon (or edge
   sliver on phones) beside the project cards. Every point stays clear of every
   measured text box by at least 24px on desktop and 12px on phones. Nothing
   here reads the DOM or a clock: the same scroll position always gives the
   same state in both directions. The unit test imports this file.
   ───────────────────────────────────────────────────────────────────────────── */

export interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface SheetSwells {
  workHead?: Box;
  workP?: Box;
  decisionHead?: Box;
  decisionRows?: Box[];
  careerHead?: Box;
  careerRows?: Box[];
  contact?: Box;
  contactKids?: Box[];
}

export interface SheetInput {
  width: number;
  height: number;
  viewport: number;
  heroBottom: number;
  proofBottom: number;
  obstacles: Box[];
  tileRows: Box[];
  swells: SheetSwells;
  settle: Box[];
}

export interface SheetPlan {
  width: number;
  height: number;
  viewport: number;
  phone: boolean;
  pad: number;
  /** Left-edge curve points from y = 0 down to y = height, sorted by y. */
  edge: Point[];
  /** Full CSS polygon() clip-path in page pixel coordinates. */
  clipPath: string;
  settle: Box[];
}

export const PHONE_WIDTH = 720;
const STEP_Y = 8;
const MIN_GAP = 2;

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const between = (v: number, a: number, b: number): number => (b > a ? clamp((v - a) / (b - a), 0, 1) : v >= b ? 1 : 0);
export const ease = (t: number): number => t * t * (3 - 2 * t);
const midY = (b: Box): number => (b.top + b.bottom) / 2;

/** First-screen curve percentages [x%, y%], matching the original hero sweep. */
const HERO_DESKTOP: readonly [number, number][] = [
  [32.0, 0.0], [35.7, 4.3], [39.4, 8.4], [43.1, 12.5], [46.8, 16.7],
  [50.4, 20.8], [54.0, 25.0], [57.5, 29.4], [60.9, 34.0], [64.2, 38.8],
  [67.4, 43.8], [70.5, 49.2], [73.3, 55.0], [76.0, 61.1], [78.5, 67.8],
  [80.8, 75.0], [82.8, 82.7], [84.5, 91.0], [86.0, 100.0],
];

const HERO_PHONE: readonly [number, number][] = [
  [28.0, 0.0], [32.1, 3.5], [36.5, 6.9], [41.1, 10.0], [45.8, 13.1],
  [50.7, 16.0], [55.6, 18.9], [60.4, 21.8], [65.3, 24.7], [70.0, 27.8],
  [74.6, 30.9], [79.0, 34.2], [83.1, 37.8], [87.0, 41.6], [90.5, 45.7],
  [93.6, 50.1], [96.2, 55.0], [98.4, 60.3], [100.0, 66.0],
];

interface Segment {
  p0: Point;
  c1: Point;
  c2: Point;
  p1: Point;
}

/** Monotone piecewise cubic through stops (Fritsch-Carlson slopes in x by y). */
function segments(points: readonly Point[]): Segment[] {
  const pts: Point[] = [];
  for (const p of [...points].sort((a, b) => a.y - b.y)) {
    const last = pts[pts.length - 1];
    if (last && p.y - last.y < MIN_GAP) continue;
    pts.push(p);
  }
  if (pts.length < 2) return [];
  const n = pts.length;
  const h: number[] = [];
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dy = pts[i + 1].y - pts[i].y;
    h.push(dy);
    d.push((pts[i + 1].x - pts[i].x) / dy);
  }
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  const out: Segment[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const k = h[i] / 3;
    out.push({
      p0,
      c1: { x: p0.x + m[i] * k, y: p0.y + k },
      c2: { x: p1.x - m[i + 1] * k, y: p1.y - k },
      p1,
    });
  }
  return out;
}

/** Evaluate x(y) along the monotone spline by solving cubic y(t) = targetY. */
function evalSplineX(segs: readonly Segment[], y: number): number {
  if (!segs.length) return 0;
  if (y <= segs[0].p0.y) return segs[0].p0.x;
  const last = segs[segs.length - 1];
  if (y >= last.p1.y) return last.p1.x;
  const seg = segs.find((s) => y <= s.p1.y) ?? last;
  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 14; iter++) {
    const t = (lo + hi) / 2;
    const u = 1 - t;
    const yt = u * u * u * seg.p0.y + 3 * u * u * t * seg.c1.y + 3 * u * t * t * seg.c2.y + t * t * t * seg.p1.y;
    if (yt < y) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  const u = 1 - t;
  return u * u * u * seg.p0.x + 3 * u * u * t * seg.c1.x + 3 * u * t * t * seg.c2.x + t * t * t * seg.p1.x;
}

/** Minimum safe x at y so every obstacle stays at least `pad` px clear. */
export function safeXAt(y: number, obstacles: readonly Box[], pad: number, padY: number, width: number): number {
  let req = 0;
  for (const o of obstacles) {
    if (y >= o.top - padY && y <= o.bottom + padY) {
      const candidate = o.right + pad;
      if (candidate > req) req = candidate;
    }
  }
  return Math.min(width, req);
}

/** Round a contour without ever moving it left of itself. Each sample first takes
    the largest value within `reach` samples, then the raised-cosine average of
    those maxima over the same reach. Every value averaged is at least the
    original one, so the clearance holds, and short lines of text no longer cut
    notches into the sheet. */
export function roundOut(values: readonly number[], reach: number): number[] {
  const n = values.length;
  const at = (i: number): number => clamp(i, 0, n - 1);
  const wide = values.map((_, i) => {
    let most = -Infinity;
    for (let j = -reach; j <= reach; j++) most = Math.max(most, values[at(i + j)]);
    return most;
  });
  return wide.map((_, i) => {
    let sum = 0;
    let total = 0;
    for (let j = -reach; j <= reach; j++) {
      const w = 1 + Math.cos((Math.PI * j) / (reach + 1));
      sum += w * wide[at(i + j)];
      total += w;
    }
    return sum / total;
  });
}

function pushAnchor(list: Point[], p: Point): void {
  const prev = list[list.length - 1];
  if (prev && p.y <= prev.y + MIN_GAP) return;
  list.push(p);
}

const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();

/** Build the continuous marbled sheet clip-path from measured boxes. */
export function buildSheet(input: SheetInput): SheetPlan {
  const { width, height, viewport, heroBottom, proofBottom, obstacles, tileRows, swells } = input;
  const phone = width <= PHONE_WIDTH;
  const pad = phone ? 12 : 24;
  const padY = phone ? 8 : 14;
  /* How far, in page pixels, the contour looks up and down when it is rounded. */
  const reach = clamp(width * 0.061, 16, 88);

  const edge: Point[] = [];
  const heroTable = phone ? HERO_PHONE : HERO_DESKTOP;
  for (const [xp, yp] of heroTable) {
    edge.push({ x: (xp / 100) * width, y: (yp / 100) * heroBottom });
  }

  const startY = phone ? Math.max(proofBottom, heroBottom * 0.66) : heroBottom;
  const anchors: Point[] = [];

  if (phone) {
    const cardsMaxRight = Math.max(0, ...tileRows.map((b) => b.right));
    const ribbonX = clamp(cardsMaxRight + pad, 0, width);
    const gapReach = width * 0.42;

    if (proofBottom > heroBottom * 0.66 + MIN_GAP) {
      pushAnchor(anchors, { x: width, y: heroBottom * 0.66 });
      pushAnchor(anchors, { x: width, y: proofBottom });
    } else {
      pushAnchor(anchors, { x: width, y: startY });
    }

    /* Gap 1: between figures strip and #mb-work heading. */
    if (swells.workHead) {
      const g1 = (proofBottom + swells.workHead.top) / 2;
      if (g1 > proofBottom + 8 && g1 < swells.workHead.top - 8) {
        pushAnchor(anchors, { x: gapReach, y: g1 });
      }
      const whSafe = safeXAt(midY(swells.workHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(whSafe, width * 0.84), y: midY(swells.workHead) });
    }

    /* Narrow to a sliver beside the project cards. */
    const firstTile = tileRows[0];
    const lastTile = tileRows[tileRows.length - 1];
    if (firstTile && lastTile) {
      pushAnchor(anchors, { x: ribbonX, y: firstTile.top + 12 });
      pushAnchor(anchors, { x: ribbonX, y: lastTile.bottom - 12 });
    }

    /* Gap 2: above Decision heading, swelling across the gap and beside the short heading. */
    if (swells.decisionHead) {
      const prevBottom = lastTile ? lastTile.bottom : proofBottom;
      const g2 = (prevBottom + swells.decisionHead.top) / 2;
      if (g2 > prevBottom + 8) pushAnchor(anchors, { x: width * 0.38, y: g2 });
      const dhSafe = safeXAt(midY(swells.decisionHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(dhSafe, width * 0.68), y: midY(swells.decisionHead) });
      if (swells.decisionRows?.length) {
        const lastDec = swells.decisionRows[swells.decisionRows.length - 1];
        pushAnchor(anchors, { x: ribbonX, y: swells.decisionRows[0].top + 20 });
        pushAnchor(anchors, { x: ribbonX, y: lastDec.bottom - 20 });
      }
    }

    /* Gap 3: above Career heading, swelling across the gap and beside "Career". */
    if (swells.careerHead) {
      const prevBottom = swells.decisionRows?.length
        ? swells.decisionRows[swells.decisionRows.length - 1].bottom
        : (swells.decisionHead?.bottom ?? proofBottom);
      const g3 = (prevBottom + swells.careerHead.top) / 2;
      if (g3 > prevBottom + 8) pushAnchor(anchors, { x: width * 0.36, y: g3 });
      const chSafe = safeXAt(midY(swells.careerHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(chSafe, width * 0.42), y: midY(swells.careerHead) });
      if (swells.careerRows?.length) {
        const lastRole = swells.careerRows[swells.careerRows.length - 1];
        pushAnchor(anchors, { x: ribbonX, y: swells.careerRows[0].top + 20 });
        pushAnchor(anchors, { x: ribbonX, y: lastRole.bottom - 20 });
      }
    }

    /* Gap 4 & Contact: swell in the gap above Contact, then fill the empty lower right. */
    if (swells.contact) {
      const prevBottom = swells.careerRows?.length
        ? swells.careerRows[swells.careerRows.length - 1].bottom
        : (swells.careerHead?.bottom ?? proofBottom);
      const kids = swells.contactKids?.length ? swells.contactKids : [swells.contact];
      const topKid = kids[0];
      const g4 = (prevBottom + topKid.top) / 2;
      if (g4 > prevBottom + 8) pushAnchor(anchors, { x: width * 0.4, y: g4 });
      const midContact = kids[Math.floor(kids.length / 2)];
      const midSafe = safeXAt(midY(midContact), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(midSafe, width * 0.85), y: midY(midContact) });
      const lastKid = kids[kids.length - 1];
      const lastSafe = safeXAt(midY(lastKid), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(lastSafe, width * 0.64), y: midY(lastKid) });
      const bottomY = Math.max(height, lastKid.bottom + 24);
      const endSafe = safeXAt(bottomY - 4, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(endSafe, width * 0.34), y: bottomY });
    } else {
      pushAnchor(anchors, { x: width * 0.42, y: height });
    }
  } else {
    const tilesMaxRight = Math.max(0, ...tileRows.map((b) => b.right));
    const ribbonSafe = Math.min(width, tilesMaxRight + pad);
    const ribbonX = clamp(ribbonSafe + Math.min(12, Math.max(0, (width - ribbonSafe) * 0.16)), ribbonSafe, width - 12);

    pushAnchor(anchors, { x: 0.86 * width, y: heroBottom });

    /* Swell wide beside "AI can draft the work" (widest at its middle). */
    if (swells.workHead) {
      const hSafe = safeXAt(midY(swells.workHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(hSafe, width * 0.56), y: midY(swells.workHead) });
      if (swells.workP) {
        const pSafe = safeXAt(midY(swells.workP), obstacles, pad, padY, width);
        pushAnchor(anchors, { x: Math.max(pSafe, width * 0.64), y: midY(swells.workP) });
      }
    }

    /* Narrow into the right-margin ribbon beside the project rows. */
    const firstTile = tileRows[0];
    const lastTile = tileRows[tileRows.length - 1];
    if (firstTile && lastTile) {
      pushAnchor(anchors, { x: ribbonX, y: firstTile.top + 36 });
      if (lastTile.bottom - firstTile.top > 400) {
        const midTileY = (firstTile.top + lastTile.bottom) / 2;
        pushAnchor(anchors, { x: Math.min(width - 10, ribbonX + 10), y: midTileY });
      }
      pushAnchor(anchors, { x: ribbonX, y: lastTile.bottom - 36 });
    }

    /* Swell wide beside the decision heading and rows. */
    if (swells.decisionHead) {
      const dhSafe = safeXAt(midY(swells.decisionHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(dhSafe, width * 0.54), y: midY(swells.decisionHead) });
    }
    if (swells.decisionRows?.length) {
      const decMid = (swells.decisionRows[0].top + swells.decisionRows[swells.decisionRows.length - 1].bottom) / 2;
      const drSafe = safeXAt(decMid, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(drSafe, width * 0.8), y: decMid });
    }

    /* Swell wide beside the career heading and flow along the career roles. */
    if (swells.careerHead) {
      const chSafe = safeXAt(midY(swells.careerHead), obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(chSafe, width * 0.52), y: midY(swells.careerHead) });
    }
    if (swells.careerRows?.length) {
      const carMid = (swells.careerRows[0].top + swells.careerRows[swells.careerRows.length - 1].bottom) / 2;
      const crSafe = safeXAt(carMid, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(crSafe, width * 0.79), y: carMid });
    }

    /* Largest swell since the first screen at Contact, closing the page. */
    if (swells.contact) {
      const cMid = midY(swells.contact);
      const cTopSafe = safeXAt(swells.contact.top + 140, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(cTopSafe, width * 0.48), y: Math.min(cMid - 60, swells.contact.top + 160) });
      const cMidSafe = safeXAt(cMid, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(cMidSafe, width * 0.44), y: cMid });
      const endSafe = safeXAt(height - 4, obstacles, pad, padY, width);
      pushAnchor(anchors, { x: Math.max(endSafe, width * 0.4), y: height });
    } else {
      pushAnchor(anchors, { x: width * 0.44, y: height });
    }
  }

  const segs = segments(anchors);
  const ys: number[] = [];
  for (let y = startY + STEP_Y; y < height; y += STEP_Y) ys.push(y);
  ys.push(height);
  const wanted = ys.map((y) => Math.max(evalSplineX(segs, y), safeXAt(y, obstacles, pad, padY, width)));
  const rounded = roundOut(wanted, Math.round(reach / STEP_Y));
  ys.forEach((y, i) => edge.push({ x: Math.min(width, rounded[i]), y }));

  const poly = [
    ...edge.map((p) => `${f1(p.x)}px ${f1(p.y)}px`),
    `${f1(width)}px ${f1(height)}px`,
    `${f1(width)}px 0px`,
  ];

  return {
    width,
    height,
    viewport,
    phone,
    pad,
    edge,
    clipPath: `polygon(${poly.join(", ")})`,
    settle: [...input.settle],
  };
}

/** Row offset in CSS pixels: distance below its place when entering, 0 by the middle or page end. */
export function settleOffset(scroll: number, row: Box, viewport: number, distance: number, maxScroll = Infinity): number {
  const start = row.top - viewport * 0.92;
  const targetEnd = midY(row) - viewport * 0.5;
  const cappedEnd = Number.isFinite(maxScroll) ? Math.min(targetEnd, Math.max(start + 40, maxScroll - 24)) : targetEnd;
  if (!(cappedEnd > start)) return 0;
  const p = between(scroll, start, cappedEnd);
  return distance * (1 - ease(p));
}

export interface ScrollState {
  rows: number[];
}

/** Everything the page draws from the scroll position alone. */
export function stateAt(plan: SheetPlan, scroll: number): ScrollState {
  const distance = plan.phone ? 16 : 26;
  const maxScroll = Math.max(0, plan.height - plan.viewport);
  return {
    rows: plan.settle.map((row) => settleOffset(scroll, row, plan.viewport, distance, maxScroll)),
  };
}

/** Shader comb flow offset: one viewport of scroll advances the comb one unit. */
export function flowAt(scroll: number, viewport: number): number {
  return scroll / Math.max(1, viewport);
}
