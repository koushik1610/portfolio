/* ─────────────────────────────────────────────────────────────────────────────
   THE VISITOR'S PART OF THE DAY. Added 2026-12-17 for the Hours theme.

   The <head> script from rotationScript() writes data-daypart on <html> before
   first paint, from the visitor's own clock. A theme that follows the clock
   reads it in tokens.css, so a night visitor never sees the day's light ground
   flash while the theme's chunk loads. The theme keeps it current while the
   page is open.

   No path aliases in this file: the unit test imports it directly.
───────────────────────────────────────────────────────────────────────────── */

/** Start hours, in order through the day. Before the first start, the last
 *  part still holds (late night runs past midnight to 06:00). */
export const DAYPARTS = [
  ["day", 6],
  ["evening", 17],
  ["night", 21],
] as const;

export type Daypart = (typeof DAYPARTS)[number][0];

export function daypartOf(hour: number): Daypart {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new RangeError(`daypartOf: hour must be 0 to 23, got ${hour}`);
  let part: Daypart = DAYPARTS[DAYPARTS.length - 1][0];
  for (const [id, from] of DAYPARTS) if (hour >= from) part = id;
  return part;
}

/** The same rule as daypartOf, as a script fragment for the <head> script.
 *  Generated from DAYPARTS so the two cannot disagree. */
export function daypartScript(): string {
  return `var d=${JSON.stringify(DAYPARTS)},h=new Date().getHours(),p=d[d.length-1][0];` +
    `for(var i=0;i<d.length;i++)if(h>=d[i][1])p=d[i][0];` +
    `document.documentElement.setAttribute("data-daypart",p);`;
}
