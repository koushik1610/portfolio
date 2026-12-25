/* The roles that sit on the planet's rim, oldest on the left. */

/** Degrees from the top of the circle for stop `i` of `total`, spread evenly
 *  across `span` degrees and centred on the top. */
export function rimAngle(i: number, total: number, span: number): number {
  if (total < 2) return 0;
  return -span / 2 + (span / (total - 1)) * i;
}
