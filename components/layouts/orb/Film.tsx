"use client";

import { useEffect, useRef, useState } from "react";
import { FRAME_COUNT, clamp, pageProgress, frameAt, zoomAt, coverRect } from "./travel";

/* The film behind the page, cut into frames. The scroll position picks one
   frame and it is drawn alone. Reduced motion and Save-Data get one still. */

const PHONE_QUERY = "(max-aspect-ratio: 3/5)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
/* The still: the whole drum in focus, before the camera goes inside it. */
const STILL = 56;

/* Compressed frames stay in memory. Only the ones near the current one are decoded. */
const HALF_WINDOW = 7;
const MAX_DECODED = 18;
const AHEAD = 45;

type Kind = "wide" | "phone";
const frameFile = (kind: Kind, n: number) => `/orb/${kind}/${String(n).padStart(3, "0")}.webp`;

function playFilm(canvas: HTMLCanvasElement, kind: Kind) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  let alive = true, raf = 0, centre = 0, drawn = "", fetching = 0;
  const blobs = new Map<number, Blob>();
  const bitmaps = new Map<number, ImageBitmap>();
  const decoding = new Set<number>();
  const retried = new Set<number>();
  const queue = Array.from({ length: FRAME_COUNT }, (_, n) => n);

  const apply = () => {
    raf = 0;
    if (!alive) return;
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    const progress = pageProgress(window.scrollY, document.documentElement.scrollHeight - window.innerHeight);
    centre = frameAt(progress);
    pump();
    load();

    /* The nearest decoded frame, until the wanted one arrives. */
    let near = -1;
    for (const n of bitmaps.keys()) if (near < 0 || Math.abs(n - centre) < Math.abs(near - centre)) near = n;
    if (near < 0) return;
    const bmp = bitmaps.get(near)!;
    /* No bigger than the frame's own pixels: more costs memory and shows nothing. */
    const scale = clamp(Math.max(bmp.width / vw, bmp.height / vh), 1, window.devicePixelRatio || 1);
    const w = Math.round(vw * scale), h = Math.round(vh * scale);
    const zoom = zoomAt(progress);
    const picture = `${near} ${zoom.toFixed(5)} ${w}x${h}`;
    if (picture === drawn) return;
    drawn = picture;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const r = coverRect(w, h, bmp.width, bmp.height, zoom);
    ctx.drawImage(bmp, r.x, r.y, r.w, r.h);
    canvas.dataset.frame = String(near);
    canvas.dataset.ready = "true";
  };

  const schedule = () => { if (alive && !raf) raf = requestAnimationFrame(apply); };

  /* Nearest first. Every twelfth frame comes early, so a jump down the page has a
     picture to start from. Far frames wait until they are near. */
  const turnOf = (n: number) => { const d = Math.abs(n - centre); return n % 12 === 0 ? Math.min(d, 20) : d; };
  const load = () => {
    while (alive && fetching < 6 && queue.length) {
      let pick = 0;
      for (let i = 1; i < queue.length; i++) if (turnOf(queue[i]) < turnOf(queue[pick])) pick = i;
      if (turnOf(queue[pick]) > AHEAD) return;
      const [n] = queue.splice(pick, 1);
      fetching++;
      fetch(frameFile(kind, n))
        .then((r) => { if (!r.ok) throw new Error(`frame ${n}: ${r.status}`); return r.blob(); })
        .then((b) => { blobs.set(n, b); })
        /* One more try. After that the neighbouring frame stands in. */
        .catch(() => { if (!retried.has(n)) { retried.add(n); queue.push(n); } })
        .finally(() => { fetching--; if (alive) { pump(); load(); } });
    }
  };

  const pump = () => {
    for (const [n, bmp] of bitmaps) if (Math.abs(n - centre) > HALF_WINDOW && bitmaps.size > 1) { bmp.close(); bitmaps.delete(n); }
    for (let d = 0; d <= HALF_WINDOW; d++) {
      for (const n of d ? [centre - d, centre + d] : [centre]) {
        const blob = blobs.get(n);
        if (!blob || bitmaps.has(n) || decoding.has(n) || decoding.size >= 3 || bitmaps.size + decoding.size >= MAX_DECODED) continue;
        decoding.add(n);
        createImageBitmap(blob)
          .then((bmp) => {
            if (!alive || Math.abs(n - centre) > HALF_WINDOW) { bmp.close(); return; }
            bitmaps.set(n, bmp);
          })
          .catch(() => { blobs.delete(n); })
          .finally(() => { decoding.delete(n); if (alive) { pump(); schedule(); } });
      }
    }
  };

  /* The page grows when a panel opens or a font arrives, which moves progress. */
  const ro = new ResizeObserver(schedule);
  ro.observe(document.body);
  ro.observe(canvas);
  window.addEventListener("scroll", schedule, { passive: true });
  schedule();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener("scroll", schedule);
    for (const bmp of bitmaps.values()) bmp.close();
    bitmaps.clear();
  };
}

interface Mode { moving: boolean; kind: Kind }

function readMode(): Mode {
  if (typeof window === "undefined") return { moving: false, kind: "wide" };
  const saveData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return {
    moving: !window.matchMedia(REDUCE_QUERY).matches && !saveData,
    kind: window.matchMedia(PHONE_QUERY).matches ? "phone" : "wide",
  };
}

export function Film() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [{ moving, kind }, setMode] = useState(readMode);

  useEffect(() => {
    const queries = [window.matchMedia(PHONE_QUERY), window.matchMedia(REDUCE_QUERY)];
    const update = () => setMode(readMode());
    for (const q of queries) q.addEventListener("change", update);
    return () => { for (const q of queries) q.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    if (!moving || !ref.current) return;
    return playFilm(ref.current, kind);
  }, [moving, kind]);

  return (
    <div className="ath-film" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- static export serves the frame as it is */}
      <img className="ath-film-still" src={frameFile(kind, moving ? 0 : STILL)} alt="" fetchPriority="high" />
      {moving ? <canvas key={kind} ref={ref} className="ath-film-canvas" /> : null}
      <div className="ath-film-veil" />
    </div>
  );
}
