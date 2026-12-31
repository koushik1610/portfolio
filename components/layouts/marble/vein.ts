/* ─────────────────────────────────────────────────────────────────────────────
   MARBLE: THE VEIN AND THE ROW SETTLE AS A FUNCTION OF SCROLL POSITION.

   The page is measured once. One vein runs down the open right side of the
   content, bending through the point measured from each project row, then the
   decision, the career and the contact. Phones keep the same vein in the edge
   gutter, bending in the gaps between rows. Nothing here reads the DOM or a
   clock: the same scroll position always gives the same vein, the same band of
   light and the same row offsets, in both directions. The unit test imports
   this file.
   ───────────────────────────────────────────────────────────────────────────── */

export interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface Block extends Box {
  id: string;
}

export interface Stop {
  x: number;
  y: number;
}

export interface VeinPlan {
  width: number;
  height: number;
  viewport: number;
  phone: boolean;
  /** Full route, sorted by y. */
  points: Stop[];
  /** Desktop: one point per measured block. Phone: the points in gaps between rows. */
  anchors: Stop[];
  /** Path points for one settling row each, in the order they were measured. */
  settle: Box[];
  /** Height of the bright band in document pixels. */
  band: number;
  /** Stroke width in CSS pixels. */
  stroke: number;
}

export interface VeinInput {
  width: number;
  height: number;
  viewport: number;
  heroBottom: number;
  blocks: Block[];
  settle: Box[];
}

export const PHONE_WIDTH = 720;
const MIN_GAP = 2;

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const between = (v: number, a: number, b: number): number => (b > a ? clamp((v - a) / (b - a), 0, 1) : v >= b ? 1 : 0);
export const ease = (t: number): number => t * t * (3 - 2 * t);

const midY = (b: Box): number => (b.top + b.bottom) / 2;

/** Stroke width for a viewport width: visible at the edge on a phone, 15px wide on a desktop. */
export function strokeAt(width: number): number {
  return clamp(width * 0.012, 5.5, 15);
}

/** Bright band height: about half a desktop screen, about a third of a phone. */
export function bandAt(width: number, viewport: number): number {
  return width <= PHONE_WIDTH ? Math.min(260, Math.max(150, viewport * 0.42)) : Math.min(420, Math.max(180, viewport * 0.52));
}

interface Segment {
  p0: Stop;
  c1: Stop;
  c2: Stop;
  p1: Stop;
}

/** Monotone piecewise cubic through the stops (Fritsch-Carlson slopes in x by y). */
function segments(points: readonly Stop[]): Segment[] {
  const pts: Stop[] = [];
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

const f2 = (v: number): string => (Math.round(v * 100) / 100).toString();

/** SVG path through stops, sorted by y. */
export function veinPath(points: readonly Stop[]): string {
  const segs = segments(points);
  if (!segs.length) {
    const only = points[0];
    return only ? `M ${f2(only.x)} ${f2(only.y)}` : "";
  }
  const first = segs[0].p0;
  let d = `M ${f2(first.x)} ${f2(first.y)}`;
  for (const s of segs) {
    d += ` C ${f2(s.c1.x)} ${f2(s.c1.y)} ${f2(s.c2.x)} ${f2(s.c2.y)} ${f2(s.p1.x)} ${f2(s.p1.y)}`;
  }
  return d;
}

/** Sample the route, for bounds and overlap checks in the unit test. */
export function sampleVein(points: readonly Stop[], steps = 12): Stop[] {
  const segs = segments(points);
  if (!segs.length) return points.length ? [{ ...points[0] }] : [];
  const out: Stop[] = [{ ...segs[0].p0 }];
  for (const s of segs) {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const e = t * t * t;
      out.push({
        x: a * s.p0.x + b * s.c1.x + c * s.c2.x + e * s.p1.x,
        y: a * s.p0.y + b * s.c1.y + c * s.c2.y + e * s.p1.y,
      });
    }
  }
  return out;
}

/** Safe x band inside the right gutter: clear of the content box and the edge. */
function gutter(blockRight: number, width: number, stroke: number): { lo: number; hi: number } {
  const lo = blockRight + stroke / 2 + 3;
  const hi = width - stroke / 2 - 2;
  return hi >= lo ? { lo, hi } : { lo: width - stroke / 2 - 1, hi: width - stroke / 2 - 1 };
}

function pushStop(points: Stop[], stop: Stop): void {
  const last = points[points.length - 1];
  if (last && stop.y - last.y < MIN_GAP) return;
  points.push(stop);
}

/** Build the route from the measured rows and blocks. */
export function buildVein(input: VeinInput): VeinPlan {
  const { width, height, viewport, heroBottom } = input;
  const phone = width <= PHONE_WIDTH;
  const stroke = strokeAt(width);
  const band = bandAt(width, viewport);
  const blocks = [...input.blocks].filter((b) => b.bottom > b.top).sort((a, b) => a.top - b.top);
  const rows = ([...input.settle].filter((b) => b.bottom > b.top).sort((a, b) => a.top - b.top));
  const points: Stop[] = [];
  const anchors: Stop[] = [];

  if (phone) {
    const boxes = rows.length ? rows : blocks;
    const right = Math.max(0, ...blocks.map((b) => b.right), ...boxes.map((b) => b.right));
    const { lo, hi } = gutter(right, width, stroke);
    const span = hi - lo;
    const gapX = lo + span * 0.1;
    const rowX = hi - span * 0.1;
    const startY = Math.max(0, heroBottom - 20);
    pushStop(points, { x: rowX, y: startY });
    let prev: Box | null = null;
    for (const row of boxes) {
      const cy = midY(row);
      if (prev) {
        const boundary = (prev.bottom + row.top) / 2;
        if (boundary > (points[points.length - 1]?.y ?? -Infinity) + 4 && boundary < cy - 4) {
          const gap = { x: gapX, y: boundary };
          pushStop(points, gap);
          anchors.push(gap);
        }
      }
      pushStop(points, { x: rowX, y: cy });
      prev = row;
    }
    const last = points[points.length - 1];
    if (last && height - 8 > last.y + MIN_GAP) pushStop(points, { x: rowX, y: height - 8 });
  } else {
    const targetRight = Math.max(0, ...blocks.map((b) => b.right));
    const { lo, hi } = gutter(targetRight, width, stroke);
    const candidate = blocks.map((b, i) => {
      const frac = i % 2 === 0 ? 0.18 : 0.82;
      const x = clamp(lo + (hi - lo) * frac, lo, hi);
      return { x, y: midY(b) };
    });
    const firstY = candidate[0]?.y ?? heroBottom + 24;
    const startY = Math.max(0, Math.min(heroBottom - 20, firstY - 24));
    const startX = candidate[0]?.x ?? (lo + hi) / 2;
    pushStop(points, { x: startX, y: startY });
    for (const stop of candidate) {
      pushStop(points, stop);
      anchors.push(stop);
    }
    const last = candidate[candidate.length - 1] ?? { x: startX, y: startY };
    const endY = Math.max(height - 8, last.y + 16);
    if (endY > last.y + MIN_GAP) pushStop(points, { x: last.x, y: endY });
  }

  return {
    width,
    height,
    viewport,
    phone,
    points,
    anchors,
    settle: [...input.settle],
    band,
    stroke,
  };
}

/** Row offset in CSS pixels: 26px below its place when entering, 0 at the middle. */
export function settleOffset(scroll: number, row: Box, viewport: number, distance: number): number {
  const start = row.top - viewport * 0.92;
  const end = midY(row) - viewport * 0.5;
  if (!(end > start)) return 0;
  const p = between(scroll, start, end);
  return distance * (1 - ease(p));
}

export interface ScrollState {
  /** Top of the bright band in document pixels. */
  bandTop: number;
  /** Document y at the middle of the viewport. */
  center: number;
  /** One translateY offset per plan.settle row. */
  rows: number[];
}

/** Everything the page draws, from the scroll position alone. */
export function stateAt(plan: VeinPlan, scroll: number): ScrollState {
  const center = scroll + plan.viewport / 2;
  const maxTop = Math.max(0, plan.height - plan.band);
  const bandTop = clamp(center - plan.band / 2, 0, maxTop);
  const distance = plan.phone ? 16 : 26;
  return {
    bandTop,
    center,
    rows: plan.settle.map((row) => settleOffset(scroll, row, plan.viewport, distance)),
  };
}

/** Shader flow offset: one viewport of scroll moves the marbling one unit. */
export function flowAt(scroll: number, viewport: number): number {
  return scroll / Math.max(1, viewport);
}
