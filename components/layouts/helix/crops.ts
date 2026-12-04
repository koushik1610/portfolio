import type { CSSProperties } from "react";
import { restAngle } from "./physics";

/* Helix's crop tables: which window of the portrait each ribbon tile shows.
   Moved out of HelixHero.tsx (council gate 2026-11-22) so the page file holds
   the page. Pure data and one style helper; nothing here touches the DOM. */

/* The tiles' photograph: PORTRAITS.photo (/profile.jpeg) printed once to black and
   white at build time (grey, contrast 1.35, brightness 1.06), so no tile runs a CSS
   filter and the whole ribbon makes one 23 KB request. */
export const RIBBON_PHOTO = "/helix-photo-bw.webp";

/* CROPS: where each photograph tile looks into the portrait (724 x 1086).
   Each entry is [x, y, zoom]: x and y are the CSS background-position in percent
   (0 is the left or top edge of the photo, 100 the right or bottom), zoom is the
   background-size as a percent of the tile's width. A tile is about 3.7 times as
   tall as it is wide, so it sees 1/zoom of the photo's width and about
   3.7 / (1.5 x zoom) of its height. The head spans roughly x 36 to 72 and
   y 31 to 65, so the non-face crops either sit in a side column (x 0 or 100 at
   zoom 340 or more, a window under 30% wide) or at the very top at zoom 700 or more
   (a window under a third of the height): leaves, the top of the hair, the shirt's
   edge against the leaves. */
export type Crop = readonly [x: number, y: number, zoom: number];
const FACE_CROPS: ReadonlyArray<Crop> = [
  [50, 47, 280], // the whole face
  [49, 50, 330], // the face, a step closer
  [51, 46, 300], // the face and hair
];
const PLAIN_CROPS: ReadonlyArray<Crop> = [
  [0, 10, 340], [52, 0, 720], [100, 50, 420], [10, 85, 420], [0, 90, 360],
  [100, 10, 380], [100, 85, 420], [0, 50, 400], [100, 92, 380], [5, 70, 500],
  [15, 0, 700],
];
/* The tile run: the plain crops, then the first seven again, with a face crop after
   the 4th, 11th and 18th: 21 tiles, the face on three of them, spread along the
   ribbon. Built as a pure expression; the stage reads the count from TILES.length. */
const FACE_EVERY = 7;
const FACE_FROM = 3;
export const TILES: ReadonlyArray<Crop> = [...PLAIN_CROPS, ...PLAIN_CROPS.slice(0, 7)].flatMap((crop, n) => {
  const k = (n - FACE_FROM) / FACE_EVERY;
  return Number.isInteger(k) && k >= 0 && k < FACE_CROPS.length ? [crop, FACE_CROPS[k]] : [crop];
});

/* Each tile's crop, its index, and its resting facing angle (the static pose for
   browsers without CSS sin(); the live wave is computed in CSS from --i). */
export const cropStyle = (c: Crop, i: number) =>
  ({ "--i": i, "--hx-a0": `${restAngle(i).toFixed(2)}deg`, "--cx": `${c[0]}%`, "--cy": `${c[1]}%`, "--cz": `${c[2]}%` }) as CSSProperties;
