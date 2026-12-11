/* The part of a picture that is under water, drawn once at screen size and
   already fading, so a frame only has to copy strips of it. */

export interface Box { x: number; y: number; w: number; h: number }
/** `cut` is how far down the picture the sunk part starts, in page pixels. */
export interface Sunk { picture: HTMLCanvasElement; cut: number }

/** How far above the still line the sunk part starts, so a wave can rise over it. */
const ABOVE = 120;

export function sunk(img: HTMLImageElement, box: Box, line: number, floor: number, dpr: number): Sunk | null {
  const cut = Math.max(0, Math.round(line - ABOVE - box.y));
  const picture = document.createElement("canvas");
  picture.width = Math.round(box.w * dpr);
  picture.height = Math.round((box.h - cut) * dpr);
  const c = picture.getContext("2d");
  if (!c || !img.naturalWidth || picture.width < 1 || picture.height < 1) return null;
  const k = img.naturalHeight / box.h;
  c.drawImage(img, 0, cut * k, img.naturalWidth, img.naturalHeight - cut * k, 0, 0, picture.width, picture.height);
  const fade = c.createLinearGradient(0, ABOVE * dpr, 0, Math.min(picture.height, (floor - box.y - cut) * dpr));
  fade.addColorStop(0, "transparent");
  fade.addColorStop(0.75, "black");
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = fade;
  c.fillRect(0, 0, picture.width, picture.height);
  return { picture, cut };
}
