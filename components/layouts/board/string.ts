/* The string, as geometry. No React here. */

export interface Pt { x: number; y: number }

/** A string that hangs between pins, as an SVG path. Slack sags more. */
export function hang(pins: readonly Pt[], slack = 1): string {
  return pins.map((p, i) => {
    if (i === 0) return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const a = pins[i - 1];
    const far = Math.hypot(p.x - a.x, p.y - a.y);
    const sag = Math.min(far * 0.3, Math.max(14, 110 - far * 0.16)) * slack;
    return `Q${((a.x + p.x) / 2).toFixed(1)} ${((a.y + p.y) / 2 + sag).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join("");
}

/** How near the loose end must be to a pin to catch on it. */
export const CATCH = 84;
export const near = (a: Pt, b: Pt): boolean => Math.hypot(a.x - b.x, a.y - b.y) < CATCH;

/** The middle of an element, measured from the corner of another. */
export function middle(el: Element, within: Element): Pt {
  const r = el.getBoundingClientRect(), o = within.getBoundingClientRect();
  return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top };
}
