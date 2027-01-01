"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./styles.css";
import { IDENTITY, PIPELINE_STAGES } from "@/lib/profile";
import { SkipLink, skipTarget, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink } from "@/components/SiteControls";
import { LineYard } from "./LineYard";

/* Line: one continuous sticky picture from the hall opening through the walk,
   the gate and the draft controls, then the page below (LineYard). The scroll
   position is the only thing that moves the picture: one linear mapping over
   the pinned stage and one frame per position. Two frames are never mixed,
   because that shows double edges. Scrolling back gives the same frame. */

const GATE_STOPPED = "The line has stopped.";
const GATE_MOVING = "You kept going, so it moves.";

type Station = {
  id: string;
  name: string;
  title: string;
  text: string;
  alt: string;
  frame: number;
};

const WALK_STATIONS: ReadonlyArray<Station> = [
  { id: "bulletins", name: PIPELINE_STAGES[0].plate, title: PIPELINE_STAGES[0].title, text: PIPELINE_STAGES[0].text, alt: "Parcels arrive at the start of a conveyor belt inside an industrial hall.", frame: 36 },
  { id: "triage", name: PIPELINE_STAGES[1].plate, title: PIPELINE_STAGES[1].title, text: PIPELINE_STAGES[1].text, alt: "Parcels move along the conveyor belt toward a sorting station.", frame: 72 },
  { id: "analysis", name: PIPELINE_STAGES[2].plate, title: PIPELINE_STAGES[2].title, text: PIPELINE_STAGES[2].text, alt: "A labeled parcel sits at an analysis station on the conveyor belt.", frame: 108 },
  { id: "human-review", name: PIPELINE_STAGES[3].plate, title: PIPELINE_STAGES[3].title, text: PIPELINE_STAGES[3].text, alt: "A yellow gate arm is down across a conveyor belt. A desk lamp lights a clipboard beside an empty stool.", frame: 144 },
];

const DRAFT_STATION = {
  id: "draft-controls",
  frame: 204,
  name: PIPELINE_STAGES[4].plate,
  title: PIPELINE_STAGES[4].title,
  text: PIPELINE_STAGES[4].text,
  alt: "A sealed crate leaves the conveyor belt at the end of the hall.",
};

const GATE_STATION = {
  frame: 168,
  alt: "A yellow gate arm lifts over the conveyor belt at the end of the hall.",
};

/* One numbered sequence and one unbroken camera move: the walk is 0 to 144, the
   gate 145 to 168, and the last move to the crate 169 to 204. */
const FRAME_MAX = 204;
const GATE_START = 145;
/* The gate card comes in while the arm is still down. Its headline changes when
   the arm has clearly left the belt. */
const GATE_CARD = 138;
const GATE_LIFT = 148;
const STEPS_SVH = 570;
const TRAVEL_SVH = STEPS_SVH - 100;
/* Decode only the frames around the current position, and keep the downloaded
   WebP bytes compressed in memory. */
/* A decoded frame is 9 to 10 MB, so 12 of them stay near 110 MB. */
const DECODE_HALF_WINDOW = 5;
const MAX_DECODED = 12;

/* Nav anchors point at scroll positions inside the pinned travel. */
const ANCHOR_BELT_SVH = (WALK_STATIONS[0].frame / FRAME_MAX) * TRAVEL_SVH;
const ANCHOR_GATE_SVH = ((GATE_START + 12) / FRAME_MAX) * TRAVEL_SVH;

type CardId = "bulletins" | "triage" | "analysis" | "human-review" | "gate" | "draft";

/* A card changes halfway between two stations. */
function cardFor(frame: number): CardId {
  if (frame <= 52) return "bulletins";
  if (frame <= 88) return "triage";
  if (frame <= 124) return "analysis";
  if (frame < GATE_CARD) return "human-review";
  if (frame <= 176) return "gate";
  return "draft";
}

function pad(n: number) { return String(n).padStart(3, "0"); }
function isPhoneSet() { if (typeof window === "undefined") return false; return window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches; }
function saveDataOn() { if (typeof navigator === "undefined") return false; const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection; return !!c?.saveData; }
function drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, w: number, h: number) {
  const iw = img.width, ih = img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

/* One frame of the sequence as a still picture. */
function Still({ frame, alt, loading, fetchPriority, className }: { frame: number; alt: string; loading?: "lazy" | "eager"; fetchPriority?: "high"; className: string }) {
  return (
    <picture className={className}>
      <source media="(max-width: 767px) and (orientation: portrait)" srcSet={`/line/phone/${pad(frame)}.webp`} width={1170} height={2048} />
      <img src={`/line/wide/${pad(frame)}.webp`} width={1920} height={1200} alt={alt} loading={loading} fetchPriority={fetchPriority} decoding="async" />
    </picture>
  );
}

function StationCard({ station, index, active }: { station: Station; index: number; active: boolean }) {
  return (
    <div className={`ln-card-wrap ${index % 2 === 0 ? "is-left" : "is-right"}${active ? " is-active" : ""}`} data-card={station.id}>
      <div className="ln-plate">
        {index === 0 ? <p className="ln-plate__note">The sequence is an illustration.</p> : null}
        <p className="ln-plate__name">{station.name}</p>
        <p className="ln-plate__title">{station.title}</p>
        <p className="ln-plate__text">{station.text}</p>
      </div>
    </div>
  );
}

function GateCard({ moving }: { moving: boolean }) {
  return (
    <div className={`ln-card-wrap is-right${moving ? " is-moving" : ""}`} data-card="gate">
      <div className="ln-gate__plate">
        <h2 id="line-gate-h" className="visually-hidden">The gate</h2>
        <p className="ln-gate__headline">
          <span className="ln-gate__headline-sizer" aria-hidden="true">{GATE_MOVING}</span>
          <span className="ln-gate__headline-live">{moving ? GATE_MOVING : GATE_STOPPED}</span>
        </p>
      </div>
    </div>
  );
}

function DraftCard() {
  return (
    <div className="ln-card-wrap is-left" data-card="draft">
      <div className="ln-plate ln-draft__plate">
        <p className="ln-plate__name">{DRAFT_STATION.name}</p>
        <p className="ln-plate__title">{DRAFT_STATION.title}</p>
        <p className="ln-plate__text">{DRAFT_STATION.text}</p>
      </div>
    </div>
  );
}

/* The visible cards sit inside the aria-hidden picture block, so their names,
   titles and text are exposed here once each, in the same order as the walk. */
function CardTextList() {
  return (
    <div className="visually-hidden">
      {WALK_STATIONS.map((s, i) => (
        <div key={s.id}>
          {i === 0 ? <p>The sequence is an illustration.</p> : null}
          <p>{s.name}</p>
          <p>{s.title}</p>
          <p>{s.text}</p>
        </div>
      ))}
      <div>
        <p>The gate</p>
        <p>{GATE_STOPPED}</p>
        <p>{GATE_MOVING}</p>
      </div>
      <div>
        <p>{DRAFT_STATION.name}</p>
        <p>{DRAFT_STATION.title}</p>
        <p>{DRAFT_STATION.text}</p>
      </div>
    </div>
  );
}

function HallCopy() {
  return (
    <div className="ln-hall__copy">
      <div className="ln-inner">
        <h1>{IDENTITY.name}</h1>
        <p className="ln-hall__role">{IDENTITY.method}</p>
      </div>
    </div>
  );
}

export default function LineHero() {
  const [moving, setMoving] = useState(false);
  const [enhanced, setEnhanced] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<HTMLDivElement | null>(null);
  const movingRef = useRef(false);

  /* Before the first paint, so the still version never shows and then jumps. */
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (saveDataOn()) return;
    setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let alive = true;
    let raf = 0;
    let sizeDirty = true;
    let forceDraw = false;
    let lastDrawn = Number.NaN;
    let lastScroll = Number.NaN;
    const kind = isPhoneSet() ? "phone" : "wide";

    /* Downloaded compressed WebP blobs. Decoded bitmaps are limited to the
       window around the current position and closed when they leave it. */
    const blobs = new Map<number, Blob>();
    const blobLoading = new Set<number>();
    const blobQueue: number[] = [];
    let blobInflight = 0;

    const bitmaps = new Map<number, ImageBitmap>();
    const decoding = new Set<number>();
    let decodeInflight = 0;
    let peakDecoded = 0;
    let center = Number.NaN;

    const syncDecoded = () => {
      if (bitmaps.size > peakDecoded) peakDecoded = bitmaps.size;
      stage.dataset.decoded = String(bitmaps.size);
      stage.dataset.decodedPeak = String(peakDecoded);
    };

    const frameUrl = (n: number) => `/line/${kind}/${pad(n)}.webp`;

    const windowOf = (c: number) => ({
      lo: Math.max(0, Math.floor(c) - DECODE_HALF_WINDOW),
      hi: Math.min(FRAME_MAX, Math.ceil(c) + DECODE_HALF_WINDOW),
    });

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        forceDraw = true;
      }
    };

    const nearestReady = (state: number) => {
      if (bitmaps.has(state)) return state;
      let best = -1;
      let bestDist = Infinity;
      for (const k of bitmaps.keys()) {
        const d = Math.abs(k - state);
        if (d < bestDist) { bestDist = d; best = k; }
      }
      return best;
    };

    const draw = (frame: number) => {
      const near = nearestReady(frame);
      const bmp = near < 0 ? undefined : bitmaps.get(near);
      if (!bmp) return;
      if (sizeDirty) { sizeCanvas(); sizeDirty = false; }
      drawCover(ctx, bmp, canvas.width, canvas.height);
      stage.dataset.ready = "true";
      stage.dataset.drawn = String(near);
      lastDrawn = near;
    };

    /* Frames near the current position go to the front of the queue. */
    const enqueueBlob = (n: number, first = false) => {
      if (n < 0 || n > FRAME_MAX || blobs.has(n) || blobLoading.has(n)) return;
      const at = blobQueue.indexOf(n);
      if (at >= 0) {
        if (!first) return;
        blobQueue.splice(at, 1);
      }
      if (first) blobQueue.unshift(n);
      else blobQueue.push(n);
    };

    const pumpBlobs = () => {
      while (alive && blobInflight < 6 && blobQueue.length > 0) {
        const n = blobQueue.shift()!;
        if (blobs.has(n) || blobLoading.has(n)) continue;
        blobLoading.add(n);
        blobInflight++;
        fetch(frameUrl(n))
          .then((r) => { if (!r.ok) throw new Error(`frame ${n}`); return r.blob(); })
          .then((b) => {
            if (!alive) return;
            blobs.set(n, b);
            blobLoading.delete(n);
            blobInflight--;
            pumpBlobs();
            pumpDecode();
          })
          .catch(() => {
            blobLoading.delete(n);
            blobInflight--;
            pumpBlobs();
          });
      }
    };

    const evictOutside = (c: number) => {
      const { lo, hi } = windowOf(c);
      let changed = false;
      for (const [n, bmp] of bitmaps) {
        if (n < lo || n > hi) {
          bmp.close();
          bitmaps.delete(n);
          changed = true;
        }
      }
      if (changed) syncDecoded();
    };

    const pumpDecode = () => {
      if (!alive || Number.isNaN(center)) return;
      const { lo, hi } = windowOf(center);
      const want: number[] = [];
      for (let n = lo; n <= hi; n++) {
        if (bitmaps.has(n) || decoding.has(n)) continue;
        if (!blobs.has(n)) { enqueueBlob(n, true); continue; }
        want.push(n);
      }
      pumpBlobs();
      want.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
      for (const n of want) {
        if (decodeInflight >= 4) break;
        if (decoding.has(n) || bitmaps.has(n)) continue;
        const blob = blobs.get(n);
        if (!blob) continue;
        decoding.add(n);
        decodeInflight++;
        createImageBitmap(blob)
          .then((bmp) => {
            decoding.delete(n);
            decodeInflight--;
            if (!alive) { bmp.close(); return; }
            const { lo: curLo, hi: curHi } = windowOf(center);
            if (n < curLo || n > curHi || bitmaps.size >= MAX_DECODED) {
              bmp.close();
            } else if (!bitmaps.has(n)) {
              bitmaps.set(n, bmp);
              syncDecoded();
              lastScroll = Number.NaN;
              forceDraw = true;
              schedule();
            }
            pumpDecode();
          })
          .catch(() => {
            decoding.delete(n);
            decodeInflight--;
            pumpDecode();
          });
      }
    };

    const requestWindow = (c: number) => {
      const windowChanged = Number.isNaN(center) || windowOf(center).lo !== windowOf(c).lo || windowOf(center).hi !== windowOf(c).hi;
      center = c;
      if (windowChanged) evictOutside(c);
      pumpDecode();
    };

    const apply = () => {
      raf = 0;
      if (!alive) return;
      const rect = stage.getBoundingClientRect();
      const stageTop = rect.top + window.scrollY;
      const travel = Math.max(1, rect.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, (window.scrollY - stageTop) / travel));
      if (p === lastScroll && !forceDraw) return;
      lastScroll = p;

      const frame = Math.round(p * FRAME_MAX);
      if (stage.dataset.state !== String(frame)) stage.dataset.state = String(frame);
      const card = cardFor(frame);
      if (stage.dataset.card !== card) stage.dataset.card = card;

      const nextMoving = frame >= GATE_LIFT;
      if (nextMoving !== movingRef.current) {
        movingRef.current = nextMoving;
        setMoving(nextMoving);
      }

      requestWindow(frame);
      if (forceDraw || lastDrawn !== frame) {
        forceDraw = false;
        draw(frame);
      }
    };

    function schedule() {
      if (!alive || raf) return;
      raf = requestAnimationFrame(apply);
    }

    const onScroll = () => schedule();
    const onResize = () => { sizeDirty = true; forceDraw = true; lastDrawn = Number.NaN; schedule(); };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    if (ro) { ro.observe(canvas); if (viewRef.current) ro.observe(viewRef.current); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    /* First the opening and the stations, so a jump lands on a real picture.
       Then every fourth frame, then the rest, once the page has loaded. */
    for (const n of [0, 1, 2, 3, 4, ...WALK_STATIONS.map((s) => s.frame), GATE_STATION.frame, DRAFT_STATION.frame]) enqueueBlob(n);
    const queueRest = () => {
      if (!alive) return;
      for (let n = 0; n <= FRAME_MAX; n += 4) enqueueBlob(n);
      for (let n = 0; n <= FRAME_MAX; n++) enqueueBlob(n);
      pumpBlobs();
    };
    if (document.readyState === "complete") queueRest();
    else window.addEventListener("load", queueRest, { once: true });
    pumpBlobs();
    syncDecoded();

    apply();

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("load", queueRest);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      for (const bmp of bitmaps.values()) bmp.close();
      bitmaps.clear();
    };
  }, [enhanced]);

  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />
      <header className="ln-bar">
        <a href="#line-main" className="ln-mark">{IDENTITY.name.split(" ")[0]}</a>
        <nav className="ln-links" aria-label="Sections">
          <a href="#line-hall">Hall</a>
          <a href="#line-belt">Belt</a>
          <a href="#line-gate">Gate</a>
          <a href="#line-work">Work</a>
          <a href="#line-decision">Decision</a>
          <a href="#line-career">Career</a>
          <a href="#line-contact">Contact</a>
        </nav>
        <div className="ln-bar__end">
          <a className="sc-askjump" href="#line-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("line-main")}>
        {enhanced ? (
          <section className="ln-stage is-enhanced" ref={stageRef} aria-label="The hall">
            <div className="ln-stage__sticky" aria-hidden="true">
              <div className="ln-stage__view" ref={viewRef}>
                <Still frame={0} alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." fetchPriority="high" className="ln-stage__open" />
                <canvas ref={canvasRef} className="ln-stage__canvas" />
              </div>
              <div className="ln-stage__cards">
                {WALK_STATIONS.map((s, i) => <StationCard key={s.id} station={s} index={i} active={false} />)}
                <GateCard moving={moving} />
                <DraftCard />
              </div>
            </div>
            <div className="ln-stage__steps">
              <div id="line-hall" className="ln-stage__step ln-stage__step--hall">
                <HallCopy />
              </div>
              <span id="line-belt" className="ln-stage__anchor" style={{ top: `${ANCHOR_BELT_SVH.toFixed(2)}svh` }} aria-hidden="true" />
              <span id="line-gate" className="ln-stage__anchor" style={{ top: `${ANCHOR_GATE_SVH.toFixed(2)}svh` }} aria-hidden="true" />
              <div className="visually-hidden">
                {WALK_STATIONS.map((s) => <p key={s.id}>{s.alt}</p>)}
                <p>{GATE_STATION.alt}</p>
                <p>{DRAFT_STATION.alt}</p>
              </div>
            </div>
            <CardTextList />
          </section>
        ) : (
          <section className="ln-stage ln-stage--static" aria-label="The hall">
            <div id="line-hall" className="ln-stage__step ln-stage__step--static ln-stage__step--hall">
              <div className="ln-stage__view">
                <Still frame={0} alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." fetchPriority="high" className="ln-stage__still" />
              </div>
              <HallCopy />
            </div>
            {WALK_STATIONS.map((s, i) => (
              <div key={s.id} id={i === 0 ? "line-belt" : undefined} className="ln-stage__step ln-stage__step--static ln-stage__step--card">
                <div className="ln-stage__view">
                  <Still frame={s.frame} alt={s.alt} loading="lazy" className="ln-stage__still" />
                </div>
                <div className="ln-stage__cards">
                  <StationCard station={s} index={i} active />
                </div>
                <p className="visually-hidden">{s.alt}</p>
              </div>
            ))}
            <div id="line-gate" className="ln-stage__step ln-stage__step--static ln-stage__step--card">
              <div className="ln-stage__view">
                <Still frame={GATE_STATION.frame} alt={GATE_STATION.alt} loading="lazy" className="ln-stage__still" />
              </div>
              <div className="ln-stage__cards">
                <GateCard moving />
              </div>
              <p className="visually-hidden">{GATE_STATION.alt}</p>
            </div>
            <div className="ln-stage__step ln-stage__step--static ln-stage__step--card">
              <div className="ln-stage__view">
                <Still frame={DRAFT_STATION.frame} alt={DRAFT_STATION.alt} loading="lazy" className="ln-stage__still" />
              </div>
              <div className="ln-stage__cards">
                <DraftCard />
              </div>
              <p className="visually-hidden">{DRAFT_STATION.alt}</p>
            </div>
          </section>
        )}

        <LineYard enhanced={enhanced} />
        <SrSummary />
      </main>
    </div>
  );
}
