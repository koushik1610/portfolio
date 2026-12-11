/* What the dial turns on. `at` is how loud the dial must be, 0 to 1. The true
   ones all sound by TUNED; everything above it is a false alarm. No React here,
   so alarms.test.mjs can check the order and that every target exists. */

/** Percentages of the portrait's own box, so they hold at every size. */
export type Spot = readonly [x: number, y: number, w: number, h: number];
/** Where the label sits. A true alarm at `left` or `right` is a line to his
 *  shoulder, not a box. `head` is right of the box, or above it on a phone. */
export type Side = "head" | "top" | "left" | "right" | "fill";
export type Fact = "title" | "detections" | "accounts" | "years";

export interface TrueAlarm { at: number; spot: Spot; side: Side; fact: Fact }
/** `wide` means the label only fits where there is room beside him. */
export interface FigureAlarm { at: number; spot: Spot; side: Side; text: string; wide?: boolean }
/** A false alarm on part of the page itself, found by selector. */
export interface PageAlarm { at: number; find: string; text: string }

export const TUNED = 0.5;

/** The four true ones, quietest first. None of them covers his face. */
export const TRUE_ALARMS: ReadonlyArray<TrueAlarm> = [
  { at: 0.1, spot: [28, -1, 43, 52], side: "head", fact: "title" },
  { at: 0.21, spot: [24, 72, 60, 25], side: "fill", fact: "detections" },
  { at: 0.32, spot: [15, 62, 13, 0], side: "left", fact: "accounts" },
  { at: 0.43, spot: [74, 57, 10, 0], side: "right", fact: "years" },
];

export const FALSE_ON_HIM: ReadonlyArray<FigureAlarm> = [
  { at: 0.56, spot: [63, 25, 8, 13], side: "right", text: "Ear, listening" },
  { at: 0.67, spot: [35, 31, 23, 10], side: "left", text: "Unexpected smile", wide: true },
  { at: 0.72, spot: [0, 74, 18, 25], side: "left", text: "Possible cloud", wide: true },
  { at: 0.79, spot: [87, 70, 13, 29], side: "right", text: "Another cloud", wide: true },
];

export const FALSE_ON_PAGE: ReadonlyArray<PageAlarm> = [
  { at: 0.59, find: ".th-btn--secondary", text: "Contains experience" },
  { at: 0.64, find: ".dt-wordmark", text: "Duplicate K" },
  { at: 0.69, find: ".sc-next", text: "Lateral movement" },
  { at: 0.75, find: ".dt-askjump", text: "Shadow AI" },
  { at: 0.81, find: ".th-btn--primary", text: "Outbound link" },
  { at: 0.85, find: ".dt-lede", text: "Confident tone" },
];

/** Letters of his name start going off here, one after another, up to full. */
export const LETTERS_FROM = 0.83;
export const letterAt = (i: number, n: number): number => LETTERS_FROM + ((0.99 - LETTERS_FROM) * i) / Math.max(1, n - 1);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** How far past the mark, and how far short of it, 0 to 1, for the ground. */
export const loudness = (level: number): number => clamp01((level - TUNED - 0.04) / 0.36);
export const quietness = (level: number): number => clamp01((TUNED - 0.04 - level) / 0.4);

/** What the dial says, given how many alarms are showing. */
export function verdict(count: number, real: number): string {
  if (count === 0) return "No alarms. Is it clean, or is it broken?";
  if (count < real) return `${count} ${count === 1 ? "alarm" : "alarms"}. What is it missing?`;
  if (count === real) return `${count} alarms, and all of them are true.`;
  return `${count} alarms. Only ${real} are true.`;
}
