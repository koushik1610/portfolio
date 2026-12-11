/* What the dial turns on. `at` is how loud the dial must be, 0 to 1. The true
   ones all sound by TUNED; everything above it is a false alarm. No React here,
   so alarms.test.mjs can check the order. */

/** Percentages of the portrait's own box. */
export type Spot = readonly [x: number, y: number, w: number, h: number];
export type Side = "top" | "left" | "right" | "in";

export interface FigureAlarm { at: number; spot: Spot; side: Side; text: string }
/** A false alarm on part of the page itself, found by selector. */
export interface PageAlarm { at: number; find: string; text: string }

export const TUNED = 0.5;

/** The four true ones, quietest first. Their words come from the profile. */
export const TRUE_SPOTS: ReadonlyArray<{ at: number; spot: Spot; side: Side }> = [
  { at: 0.1, spot: [28, -1, 43, 52], side: "top" },
  { at: 0.21, spot: [19, 69, 64, 27], side: "in" },
  { at: 0.32, spot: [31, 21.5, 28, 8], side: "left" },
  { at: 0.43, spot: [35, 31, 23, 10], side: "right" },
];

export const FALSE_ON_HIM: ReadonlyArray<FigureAlarm> = [
  { at: 0.56, spot: [63, 25, 8, 13], side: "right", text: "Ear, listening" },
  { at: 0.62, spot: [53, 57, 14, 14], side: "right", text: "Collar, open to the public" },
  { at: 0.67, spot: [35, 41, 24, 9], side: "left", text: "Beard, unpatched" },
  { at: 0.72, spot: [0, 66, 18, 33], side: "top", text: "Possible cloud" },
  { at: 0.79, spot: [84, 61, 16, 30], side: "in", text: "Another cloud" },
];

export const FALSE_ON_PAGE: ReadonlyArray<PageAlarm> = [
  { at: 0.59, find: ".th-btn--secondary", text: "Contains experience" },
  { at: 0.64, find: ".dt-wordmark", text: "Duplicate K" },
  { at: 0.69, find: ".sc-next", text: "Lateral movement" },
  { at: 0.75, find: ".dt-askjump", text: "Shadow AI" },
  { at: 0.81, find: ".th-btn--primary", text: "Outbound link" },
  { at: 0.85, find: ".dt-lede", text: "Confident tone" },
  { at: 0.9, find: ".dt-dial input", text: "Someone is touching the dial" },
];

/** Letters of his name start going off here, one after another, up to full. */
export const LETTERS_FROM = 0.83;
export const letterAt = (i: number, n: number): number => LETTERS_FROM + ((0.99 - LETTERS_FROM) * i) / Math.max(1, n - 1);

/** What the dial says, given how many alarms are showing. */
export function verdict(count: number, real: number): string {
  if (count === 0) return "No alarms. Is it clean, or is it broken?";
  if (count < real) return `${count} ${count === 1 ? "alarm" : "alarms"}. What is it missing?`;
  if (count === real) return `${count} alarms, and all of them are true.`;
  return `${count} alarms. Only ${real} are true.`;
}
