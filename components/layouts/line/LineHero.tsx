"use client";

import { useEffect, useRef, useState } from "react";
import "./styles.css";
import {
  IDENTITY,
  EMAIL,
  EMAIL_HREF,
  PROJECTS,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  PIPELINE_STAGES,
  decisionById,
} from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Line: one continuous sticky picture from hall opening through walk, gate and
   draft controls, then work/decision/career/contact. The scroll position is the
   only thing that moves the picture: one linear mapping over the pinned stage,
   with the picture cut from the gate to the draft still at the end. Scrolling
   back gives the same frame at the same scroll position. */

const DECISION = decisionById("d-12");

const GATE_STOPPED = "The line has stopped.";
const GATE_MOVING = "You kept going, so it moves.";
/* The arm starts to lift at this gate frame, so the headline changes with it. */
const GATE_LIFT_FRAME = 2;

type Station = {
  id: string;
  file: string;
  name: string;
  title: string;
  text: string;
  alt: string;
  frame: number;
};

const WALK_STATIONS: ReadonlyArray<Station> = [
  { id: "bulletins", file: "1-bulletins", name: PIPELINE_STAGES[0].plate, title: PIPELINE_STAGES[0].title, text: PIPELINE_STAGES[0].text, alt: "Parcels arrive at the start of a conveyor belt inside an industrial hall.", frame: 18 },
  { id: "triage", file: "2-triage", name: PIPELINE_STAGES[1].plate, title: PIPELINE_STAGES[1].title, text: PIPELINE_STAGES[1].text, alt: "Parcels move along the conveyor belt toward a sorting station.", frame: 36 },
  { id: "analysis", file: "3-analysis", name: PIPELINE_STAGES[2].plate, title: PIPELINE_STAGES[2].title, text: PIPELINE_STAGES[2].text, alt: "A labeled parcel sits at an analysis station on the conveyor belt.", frame: 54 },
  { id: "human-review", file: "4-human-review", name: PIPELINE_STAGES[3].plate, title: PIPELINE_STAGES[3].title, text: PIPELINE_STAGES[3].text, alt: "A yellow gate arm is down across a conveyor belt. A desk lamp lights a clipboard beside an empty stool.", frame: 72 },
];

const DRAFT_STATION = {
  id: "draft-controls",
  file: "5-draft-controls",
  name: PIPELINE_STAGES[4].plate,
  title: PIPELINE_STAGES[4].title,
  text: PIPELINE_STAGES[4].text,
  alt: "A sealed crate leaves the conveyor belt at the end of the hall.",
};

const GATE_STATION = {
  file: "gate",
  alt: "A yellow gate arm lifts over the conveyor belt at the end of the hall.",
};

/* The walk uses frames 0 to 71; gate frame 0 is the same view as walk frame
   72, so it is not played twice. That gives 72 walk states and 25 gate states. */
const WALK_STATES = 72;
const GATE_FRAMES = 25;
const STATE_MAX = WALK_STATES + GATE_FRAMES - 1;
const SCENE_SPLIT = 0.82;
const STEPS_SVH = 640;
const TRAVEL_SVH = STEPS_SVH - 100;
/* Decode only the frames around the current position, and keep the downloaded
   WebP bytes compressed in memory. */
const DECODE_HALF_WINDOW = 8;
const MAX_DECODED = 20;
const GATE_LIFT_STATE = WALK_STATES + GATE_LIFT_FRAME;

/* Nav anchors point at scroll positions inside the pinned travel. */
const ANCHOR_BELT_SVH = (SCENE_SPLIT * WALK_STATIONS[0].frame / STATE_MAX) * TRAVEL_SVH;
const ANCHOR_GATE_SVH = (SCENE_SPLIT * (WALK_STATES + 12) / STATE_MAX) * TRAVEL_SVH;

type CardId = "bulletins" | "triage" | "analysis" | "human-review" | "gate" | "draft";

function cardFor(state: number, draft: boolean): CardId {
  if (draft) return "draft";
  if (state <= 26) return "bulletins";
  if (state <= 44) return "triage";
  if (state <= 62) return "analysis";
  if (state <= 71) return "human-review";
  return "gate";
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

type PictureProps = {
  file?: string;
  phoneSrc?: string;
  wideSrc?: string;
  alt: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
  width?: number;
  height?: number;
};

function Picture({ file, phoneSrc, wideSrc, alt, loading, fetchPriority, className, width, height }: PictureProps) {
  const phone = phoneSrc ?? `/line/${file}-phone.webp`;
  const wide = wideSrc ?? `/line/${file}-wide.webp`;
  return (
    <picture className={className}>
      <source media="(max-width: 767px) and (orientation: portrait)" srcSet={phone} width={780} height={1688} />
      <img src={wide} width={width ?? 1920} height={height ?? 1200} alt={alt} loading={loading} fetchPriority={fetchPriority} decoding="async" />
    </picture>
  );
}

function SectionHead({ id, children }: { id: string; children: React.ReactNode }) {
  return <div className="ln-sec-head"><h2 id={`${id}-h`}>{children}</h2></div>;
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
  const draftSceneRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<HTMLDivElement | null>(null);
  const movingRef = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (saveDataOn()) return;
    setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const draftScene = draftSceneRef.current;
    if (!stage || !canvas || !draftScene) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let alive = true;
    let raf = 0;
    let sizeDirty = true;
    let forceDraw = false;
    let lastDrawn = Number.NaN;
    let lastState = -1;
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

    const frameUrl = (n: number) => n < WALK_STATES
      ? `/line/walk-${kind}/${pad(n)}.webp`
      : `/line/gate-${kind}/${pad(n - WALK_STATES)}.webp`;

    const windowOf = (c: number) => ({
      lo: Math.max(0, Math.floor(c) - DECODE_HALF_WINDOW),
      hi: Math.min(STATE_MAX, Math.ceil(c) + DECODE_HALF_WINDOW),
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

    const drawBlend = (s: number) => {
      if (sizeDirty) { sizeCanvas(); sizeDirty = false; }
      const w = canvas.width, h = canvas.height;
      let a = Math.max(0, Math.min(STATE_MAX, Math.floor(s)));
      let b = Math.min(STATE_MAX, a + 1);
      let frac = Math.min(1, Math.max(0, s - a));
      if (s >= STATE_MAX - 1e-6) { a = STATE_MAX; b = STATE_MAX; frac = 0; }
      const bmpA = bitmaps.get(a);
      const bmpB = bitmaps.get(b);
      if (bmpA && bmpB && b !== a && frac > 0.002) {
        ctx.clearRect(0, 0, w, h);
        drawCover(ctx, bmpA, w, h);
        ctx.globalAlpha = frac;
        drawCover(ctx, bmpB, w, h);
        ctx.globalAlpha = 1;
      } else if (bmpA) {
        ctx.clearRect(0, 0, w, h);
        drawCover(ctx, bmpA, w, h);
      } else if (bmpB) {
        ctx.clearRect(0, 0, w, h);
        drawCover(ctx, bmpB, w, h);
      } else {
        const near = nearestReady(s);
        if (near < 0) return;
        const bmp = bitmaps.get(near);
        if (!bmp) return;
        ctx.clearRect(0, 0, w, h);
        drawCover(ctx, bmp, w, h);
      }
      stage.dataset.ready = "true";
      lastDrawn = s;
    };

    const enqueueBlob = (n: number) => {
      if (n < 0 || n > STATE_MAX) return;
      if (blobs.has(n) || blobLoading.has(n) || blobQueue.includes(n)) return;
      blobQueue.push(n);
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
        if (!blobs.has(n)) { enqueueBlob(n); continue; }
        want.push(n);
      }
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

      const draft = p >= SCENE_SPLIT;
      const sFloat = draft
        ? STATE_MAX
        : Math.min(STATE_MAX, Math.max(0, (p / SCENE_SPLIT) * STATE_MAX));
      const state = draft ? STATE_MAX : Math.round(sFloat);
      const scene = draft ? "draft" : state >= WALK_STATES ? "gate" : "walk";
      if (stage.dataset.scene !== scene) stage.dataset.scene = scene;
      if (lastState !== state) {
        lastState = state;
        stage.dataset.state = String(state);
      }
      const card = cardFor(state, draft);
      if (stage.dataset.card !== card) stage.dataset.card = card;

      const nextMoving = state >= GATE_LIFT_STATE;
      if (nextMoving !== movingRef.current) {
        movingRef.current = nextMoving;
        setMoving(nextMoving);
      }

      /* Draw the nearest decoded frame first on a fast jump, so the canvas
         never goes empty while the target frames decode. */
      const a = Math.min(STATE_MAX, Math.floor(sFloat));
      const b = Math.min(STATE_MAX, a + 1);
      if (!bitmaps.has(a) && !bitmaps.has(b)) {
        const near = nearestReady(sFloat);
        if (near >= 0) {
          if (sizeDirty) { sizeCanvas(); sizeDirty = false; }
          const bmp = bitmaps.get(near);
          if (bmp) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawCover(ctx, bmp, canvas.width, canvas.height);
            stage.dataset.ready = "true";
          }
        }
      }
      requestWindow(sFloat);
      if (forceDraw || lastDrawn !== sFloat) {
        forceDraw = false;
        drawBlend(sFloat);
      }

      const t = draft ? Math.min(1, Math.max(0, (p - SCENE_SPLIT) / (1 - SCENE_SPLIT))) : 0;
      draftScene.style.transform = `translateY(${((0.5 - t) * 3).toFixed(3)}%) scale(${(1.12 - t * 0.07).toFixed(4)})`;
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

    const priority = [0, 18, 36, 54, 71, 72, 84, 96, 63, 27, 45];
    const anchors = [0, 18, 36, 54, 71, 72, 84, 96];
    for (const n of priority) enqueueBlob(n);
    const rest: number[] = [];
    for (let i = 0; i <= STATE_MAX; i++) if (!priority.includes(i)) rest.push(i);
    rest.sort((a, b) => {
      const da = Math.min(...anchors.map((k) => Math.abs(k - a)));
      const db = Math.min(...anchors.map((k) => Math.abs(k - b)));
      return da - db || a - b;
    });
    for (const n of rest) enqueueBlob(n);
    pumpBlobs();
    syncDecoded();

    apply();

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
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
                <Picture file="open" alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." fetchPriority="high" className="ln-stage__open" />
                <canvas ref={canvasRef} className="ln-stage__canvas" />
                <div className="ln-draft__scene" ref={draftSceneRef}>
                  <Picture file={DRAFT_STATION.file} alt={DRAFT_STATION.alt} loading="eager" />
                </div>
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
                <Picture file="open" alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." fetchPriority="high" className="ln-stage__still" />
              </div>
              <HallCopy />
            </div>
            {WALK_STATIONS.map((s, i) => (
              <div key={s.id} id={i === 0 ? "line-belt" : undefined} className="ln-stage__step ln-stage__step--static ln-stage__step--card">
                <div className="ln-stage__view">
                  <Picture file={s.file} alt={s.alt} loading="lazy" className="ln-stage__still" />
                </div>
                <div className="ln-stage__cards">
                  <StationCard station={s} index={i} active />
                </div>
                <p className="visually-hidden">{s.alt}</p>
              </div>
            ))}
            <div id="line-gate" className="ln-stage__step ln-stage__step--static ln-stage__step--card">
              <div className="ln-stage__view">
                <Picture wideSrc="/line/gate-wide/024.webp" phoneSrc="/line/gate-phone/024.webp" alt={GATE_STATION.alt} loading="lazy" width={1440} height={900} className="ln-stage__still" />
              </div>
              <div className="ln-stage__cards">
                <GateCard moving={false} />
              </div>
              <p className="visually-hidden">{GATE_STATION.alt}</p>
            </div>
            <div className="ln-stage__step ln-stage__step--static ln-stage__step--card">
              <div className="ln-stage__view">
                <Picture file={DRAFT_STATION.file} alt={DRAFT_STATION.alt} loading="lazy" className="ln-stage__still" />
              </div>
              <div className="ln-stage__cards">
                <DraftCard />
              </div>
              <p className="visually-hidden">{DRAFT_STATION.alt}</p>
            </div>
          </section>
        )}

        <section id="line-work" className="ln-work">
          <div className="ln-inner">
            <SectionHead id="line-work">Work</SectionHead>
            {(() => {
              const [feature, ...rest] = PROJECTS;
              const middle = rest.slice(0, 5);
              return (
                <div className="ln-work__groups">
                  <article className="ln-work__feature">
                    <div className="ln-work__feature-fig">
                      {feature.stat ? (<><strong>{feature.stat.value}</strong><span>{feature.statLabel ?? feature.stat.label}</span></>) : null}
                    </div>
                    <div className="ln-work__feature-body">
                      <h3>{feature.name}</h3>
                      <p>{feature.prose.medium}</p>
                      <p className="ln-work__feature-meta"><span>{STATUS_LABEL[feature.status]}</span><span>{feature.stack.join(", ")}</span></p>
                    </div>
                  </article>

                  <div className="ln-work__grid">
                    {middle.map((p, i) => (
                      <article key={p.id} className={`ln-work__card${i === 4 ? " is-wide" : ""}`}>
                        <div className="ln-work__card-rule" aria-hidden="true" />
                        <div className="ln-work__card-inner">
                          <div className="ln-work__card-fig">
                            {p.stat ? (<><strong>{p.stat.value}</strong><span>{p.statLabel ?? p.stat.label}</span></>) : null}
                          </div>
                          <div className="ln-work__card-body">
                            <h3>{p.name}</h3>
                            <p>{p.prose.medium}</p>
                            <p className="ln-work__card-meta"><span>{STATUS_LABEL[p.status]}</span><span>{p.stack.join(", ")}</span></p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
          {(() => {
            const last = PROJECTS[6];
            if (!last) return null;
            return (
              <article className="ln-work__last">
                <div className="ln-inner ln-work__last-inner">
                  <p className="ln-work__last-label">The pipeline</p>
                  <h3>{last.name}</h3>
                  <p className="ln-work__last-text">{last.prose.medium}</p>
                  <a className="ln-work__last-link" href="#line-belt">Walk the line again</a>
                </div>
              </article>
            );
          })()}
        </section>

        <section id="line-decision" className="ln-decision">
          <div className="ln-inner">
            <SectionHead id="line-decision">One decision</SectionHead>
            <div className="ln-decision__grid">
              <div className="ln-decision__left"><h3>{DECISION.title}</h3><p>{DECISION.problem}</p></div>
              <div className="ln-decision__right">
                <p className="ln-decision__choice-label">I chose</p>
                <p className="ln-decision__choice">{DECISION.decided}</p>
                <p className="ln-decision__rejected-label">I turned down</p>
                <p className="ln-decision__rejected">{DECISION.rejected}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="line-career" className="ln-career">
          <div className="ln-inner">
            <SectionHead id="line-career">Career</SectionHead>
            <ol className="ln-career__list">
              {CAREER.map((r) => (
                <li key={r.id} className="ln-career__col">
                  <div className="ln-career__rule" aria-hidden="true" />
                  <p className="ln-career__period">{period(r.period)}</p>
                  <h3>{r.title}</h3>
                  <p className="ln-career__org">{r.org}</p>
                  <p>{r.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="line-contact" className="ln-contact">
          <div className="ln-inner">
            <SectionHead id="line-contact">Contact</SectionHead>
            <div className="ln-contact__grid">
              <div className="ln-contact__left">
                <p className="ln-contact__email"><a href={EMAIL_HREF}>{EMAIL}</a></p>
                <CtaRow />
                <CopyEmail />
                <p className="ln-contact__avail">{AVAILABILITY}</p>
              </div>
              <div className="ln-contact__right">
                <ul className="ln-contact__list">
                  {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                    <li key={c.k}><ContactLabel k={c.k} /><a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.v}</a></li>
                  ))}
                  <li><a href="/experiments/">Experiments</a></li>
                </ul>
                <AskAI id="line-ask" />
              </div>
            </div>
            <p className="ln-colophon">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
          </div>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
