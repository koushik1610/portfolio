/* A pin-tumbler lock, as numbers. Each pin is cut in two, and it is picked when
   the cut reaches the line. Pure, so a test can run it. */

/** Where the line is, up from the floor of the chamber, in percent of its height. */
export const LINE = 66;
/** How far a pin can be pushed, in the same percent. */
export const TRAVEL = 54;
/** The lower part of each pin, in the same percent. Four pins, four cuts. */
export const PINS = [32, 46, 22, 39] as const;
/** How near the cut must be to the line, on the 0 to 100 scale of a push. */
export const CATCH = 8;

/** The upper part of every pin, in the same percent. */
export const UPPER = 26;

/** The push, 0 to 100, that brings a pin's cut to the line. */
export const target = (lower: number): number => ((LINE - lower) / TRAVEL) * 100;
export const isSet = (lower: number, push: number): boolean => Math.abs(push - target(lower)) <= CATCH;
export const isOpen = (pushes: readonly number[]): boolean => PINS.every((p, i) => isSet(p, pushes[i]));
/** Snaps a push to the line when it is near enough. */
export const settle = (lower: number, push: number): number => (isSet(lower, push) ? target(lower) : push);
