"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import "./styles.css";
import boardsData from "./boards.json";
import {
  BOARD_DIMENSIONS,
  WIDE_FOCUS_Y,
  WIDE_FRAME_MAX,
  phoneStripIndex,
  placeBoards,
  type BoardsData,
} from "./boards";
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

const BOARDS = boardsData as unknown as BoardsData;

type Station = {
  id: string;
  name: string;
  title: string;
  text: string;
  alt: string;
  wideFrame: number;
  phoneFrame: number;
};

const STATIONS: ReadonlyArray<Station> = [
  {
    id: "bulletins",
    name: PIPELINE_STAGES[0].plate,
    title: PIPELINE_STAGES[0].title,
    text: PIPELINE_STAGES[0].text,
    alt: "Parcels arrive at the start of a conveyor belt inside an industrial hall.",
    wideFrame: 46,
    phoneFrame: 36,
  },
  {
    id: "triage",
    name: PIPELINE_STAGES[1].plate,
    title: PIPELINE_STAGES[1].title,
    text: PIPELINE_STAGES[1].text,
    alt: "Parcels move along the conveyor belt toward a sorting station.",
    wideFrame: 92,
    phoneFrame: 72,
  },
  {
    id: "analysis",
    name: PIPELINE_STAGES[2].plate,
    title: PIPELINE_STAGES[2].title,
    text: PIPELINE_STAGES[2].text,
    alt: "A labeled parcel sits at an analysis station on the conveyor belt.",
    wideFrame: 138,
    phoneFrame: 108,
  },
  {
    id: "human-review",
    name: PIPELINE_STAGES[3].plate,
    title: PIPELINE_STAGES[3].title,
    text: PIPELINE_STAGES[3].text,
    alt: "A yellow gate arm is down across a conveyor belt. A desk lamp lights a clipboard beside an empty stool.",
    wideFrame: 184,
    phoneFrame: 144,
  },
  {
    id: "draft",
    name: PIPELINE_STAGES[4].plate,
    title: PIPELINE_STAGES[4].title,
    text: PIPELINE_STAGES[4].text,
    alt: "A sealed crate leaves the conveyor belt at the end of the hall.",
    wideFrame: 244,
    phoneFrame: 204,
  },
];

const GATE_ALT = "A yellow gate arm lifts over the conveyor belt at the end of the hall.";

/* Desktop frames: walk 0 to 184, gate 185 to 208, last move 209 to 244.
   Phone frames: walk 0 to 144, gate 145 to 168, last move 169 to 204. */
const WIDE_STEPS_SVH = 690;
const WIDE_GATE_START = 185;
const WIDE_GATE_MID = WIDE_GATE_START + 12;

const PHONE_FRAME_MAX = 204;
const PHONE_STEPS_SVH = 570;
const PHONE_GATE_START = 145;
const PHONE_GATE_MID = PHONE_GATE_START + 12;

/* Decode only the frames around the current position, and keep the downloaded
   WebP bytes compressed in memory. */
/* A decoded frame is 9 to 10 MB, so 12 of them stay near 110 MB. */
const DECODE_HALF_WINDOW = 5;
const MAX_DECODED = 12;

const PHONE_MEDIA = "(max-width: 1100px) and (orientation: portrait)";

function pad(n: number) { return String(n).padStart(3, "0"); }
function saveDataOn() { if (typeof navigator === "undefined") return false; const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection; return !!c?.saveData; }
function drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, w: number, h: number, focusY: number) {
  const iw = img.width, ih = img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) * focusY;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

/* One frame of the sequence as a still picture. */
function Still({
  wideFrame,
  phoneFrame,
  alt,
  loading,
  fetchPriority,
  className,
}: {
  wideFrame: number;
  phoneFrame: number;
  alt: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high";
  className: string;
}) {
  return (
    <picture className={className}>
      <source media={PHONE_MEDIA} srcSet={`/line/phone/${pad(phoneFrame)}.webp`} width={1170} height={2048} />
      <img src={`/line/wide/${pad(wideFrame)}.webp`} width={1920} height={1200} alt={alt} loading={loading} fetchPriority={fetchPriority} decoding="async" />
    </picture>
  );
}

/* The five board texts. Placed by placeBoards, for one frame at a time. */
function BoardTexts({ boardsRef }: { boardsRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div className="ln-stage__boards" ref={boardsRef} aria-hidden="true">
      {STATIONS.map((s, i) => (
        <div
          key={s.id}
          className={`ln-board${s.id === "human-review" ? " ln-board--review" : ""}`}
          data-board={s.id}
          style={{
            width: `${BOARD_DIMENSIONS[i].width}px`,
            height: `${BOARD_DIMENSIONS[i].height}px`,
          }}
        >
          <p className="ln-board__name">{s.name}</p>
          <p className="ln-board__title">{s.title}</p>
          <p className="ln-board__text">{s.text}</p>
        </div>
      ))}
    </div>
  );
}

/* The board texts on one still picture, for the version without motion. */
function StillBoards({ frame }: { frame: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const els = Array.from(box.querySelectorAll<HTMLElement>(".ln-board"));
    const place = () => {
      const r = box.getBoundingClientRect();
      placeBoards(els, BOARDS.frames, frame, r.width, r.height);
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [frame]);
  return <BoardTexts boardsRef={ref} />;
}

function StationCard({ station, index, active }: { station: Station; index: number; active: boolean }) {
  return (
    <div className={`ln-card-wrap ${index % 2 === 0 ? "is-left" : "is-right"}${active ? " is-active" : ""}`} data-card={station.id}>
      <div className="ln-plate">
        <p className="ln-plate__name">{station.name}</p>
        <p className="ln-plate__title">{station.title}</p>
        <p className="ln-plate__text">{station.text}</p>
      </div>
    </div>
  );
}

/* The visible boards and cards sit inside the aria-hidden picture block, so
   their names, titles and text are exposed here once each, in order. */
function StageTextList() {
  return (
    <div className="visually-hidden">
      {STATIONS.map((s) => (
        <div key={s.id}>
          <p>{s.name}</p>
          <p>{s.title}</p>
          <p>{s.text}</p>
        </div>
      ))}
    </div>
  );
}

function HallCopy() {
  return (
    <div className="ln-hall__copy">
      <div className="ln-inner">
        <h1>{IDENTITY.name}</h1>
        <p className="ln-hall__role">{IDENTITY.method}</p>
        <p className="ln-hall__note">The sequence is an illustration.</p>
      </div>
    </div>
  );
}

export default function LineHero() {
  const [enhanced, setEnhanced] = useState(false);
  const [phoneSet, setPhoneSet] = useState(false);
  /* Script runs, but motion or data use is reduced: the texts sit on the
     boards of the still pictures. Without script the cards carry them. */
  const [stillBoards, setStillBoards] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<HTMLDivElement | null>(null);
  const boardsRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);

  /* Before the first paint, so the still version never shows and then jumps. */
  useLayoutEffect(() => {
    const mq = window.matchMedia(PHONE_MEDIA);
    setPhoneSet(mq.matches);
    const onMq = () => setPhoneSet(mq.matches);
    mq.addEventListener("change", onMq);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && !saveDataOn()) {
      setEnhanced(true);
    } else {
      setStillBoards(true);
    }
    return () => mq.removeEventListener("change", onMq);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!stage || !canvas || !view) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let alive = true;
    let raf = 0;
    let sizeDirty = true;
    let forceDraw = false;
    let lastDrawn = Number.NaN;
    let lastScroll = Number.NaN;
    const kind = phoneSet ? "phone" : "wide";
    const frameMax = phoneSet ? PHONE_FRAME_MAX : WIDE_FRAME_MAX;
    const stationFrames = STATIONS.map((s) => (phoneSet ? s.phoneFrame : s.wideFrame));
    const gateMid = phoneSet ? PHONE_GATE_MID : WIDE_GATE_MID;

    const boardEls = boardsRef.current
      ? Array.from(boardsRef.current.querySelectorAll<HTMLElement>(".ln-board"))
      : [];

    const syncBoards = (drawnFrame: number) => {
      if (phoneSet || boardEls.length === 0) return;
      const r = view.getBoundingClientRect();
      placeBoards(boardEls, BOARDS.frames, drawnFrame, r.width, r.height);
    };

    const syncStrip = (drawnFrame: number) => {
      if (!phoneSet || !stripRef.current) return;
      const idx = phoneStripIndex(drawnFrame);
      stripRef.current.style.transform = `translate3d(0, ${(-idx * 100).toFixed(4)}%, 0)`;
    };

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
      hi: Math.min(frameMax, Math.ceil(c) + DECODE_HALF_WINDOW),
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
      if (!bmp) {
        /* Still frame 0 is showing until the first bitmap decodes. */
        syncBoards(0);
        syncStrip(0);
        return;
      }
      if (sizeDirty) { sizeCanvas(); sizeDirty = false; }
      drawCover(ctx, bmp, canvas.width, canvas.height, phoneSet ? 0.5 : WIDE_FOCUS_Y);
      stage.dataset.ready = "true";
      stage.dataset.drawn = String(near);
      lastDrawn = near;
      syncBoards(near);
      syncStrip(near);
    };

    /* Frames near the current position go to the front of the queue. */
    const enqueueBlob = (n: number, first = false) => {
      if (n < 0 || n > frameMax || blobs.has(n) || blobLoading.has(n)) return;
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

      const frame = Math.round(p * frameMax);
      if (stage.dataset.state !== String(frame)) stage.dataset.state = String(frame);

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
    if (ro) { ro.observe(canvas); ro.observe(view); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    /* First the opening and the stations, so a jump lands on a real picture.
       Then every fourth frame, then the rest, once the page has loaded. */
    for (const n of [0, 1, 2, 3, 4, ...stationFrames, gateMid]) enqueueBlob(n);
    const queueRest = () => {
      if (!alive) return;
      for (let n = 0; n <= frameMax; n += 4) enqueueBlob(n);
      for (let n = 0; n <= frameMax; n++) enqueueBlob(n);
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
  }, [enhanced, phoneSet]);

  const frameMax = phoneSet ? PHONE_FRAME_MAX : WIDE_FRAME_MAX;
  const boardsOnStills = stillBoards && !phoneSet;
  const stepsSvh = phoneSet ? PHONE_STEPS_SVH : WIDE_STEPS_SVH;
  const travelSvh = stepsSvh - 100;
  const beltFrame = phoneSet ? STATIONS[0].phoneFrame : STATIONS[0].wideFrame;
  const gateMid = phoneSet ? PHONE_GATE_MID : WIDE_GATE_MID;
  const anchorBeltSvh = (beltFrame / frameMax) * travelSvh;
  const anchorGateSvh = (gateMid / frameMax) * travelSvh;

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
                <Still
                  wideFrame={0}
                  phoneFrame={0}
                  alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk."
                  fetchPriority="high"
                  className="ln-stage__open"
                />
                <canvas ref={canvasRef} className="ln-stage__canvas" />
                {!phoneSet ? (
                  <BoardTexts boardsRef={boardsRef} />
                ) : null}
              </div>
              {phoneSet ? (
                <div className="ln-stage__cards">
                  <div className="ln-strip" ref={stripRef}>
                    {STATIONS.map((s) => (
                      <div key={s.id} className="ln-strip__cell" data-card={s.id}>
                        <p className="ln-plate__name">{s.name}</p>
                        <p className="ln-plate__title">{s.title}</p>
                        <p className="ln-plate__text">{s.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="ln-stage__steps">
              <div id="line-hall" className="ln-stage__step ln-stage__step--hall">
                <HallCopy />
              </div>
              <span id="line-belt" className="ln-stage__anchor" style={{ top: `${anchorBeltSvh.toFixed(2)}svh` }} aria-hidden="true" />
              <span id="line-gate" className="ln-stage__anchor" style={{ top: `${anchorGateSvh.toFixed(2)}svh` }} aria-hidden="true" />
              <div className="visually-hidden">
                {STATIONS.map((s) => <p key={s.id}>{s.alt}</p>)}
                <p>{GATE_ALT}</p>
              </div>
            </div>
            <StageTextList />
          </section>
        ) : (
          <section className="ln-stage ln-stage--static" aria-label="The hall">
            <div id="line-hall" className="ln-stage__step ln-stage__step--static ln-stage__step--hall">
              <div className="ln-stage__view">
                <Still
                  wideFrame={0}
                  phoneFrame={0}
                  alt="A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk."
                  fetchPriority="high"
                  className="ln-stage__still"
                />
                {boardsOnStills ? <StillBoards frame={0} /> : null}
              </div>
              <HallCopy />
            </div>
            {STATIONS.map((s, i) => (
              <div
                key={s.id}
                id={i === 0 ? "line-belt" : i === 3 ? "line-gate" : undefined}
                className="ln-stage__step ln-stage__step--static ln-stage__step--card"
              >
                <div className="ln-stage__view">
                  <Still wideFrame={s.wideFrame} phoneFrame={s.phoneFrame} alt={s.alt} loading="lazy" className="ln-stage__still" />
                  {boardsOnStills ? <StillBoards frame={s.wideFrame} /> : null}
                </div>
                {boardsOnStills ? (
                  <div className="visually-hidden">
                    <p>{s.name}</p>
                    <p>{s.title}</p>
                    <p>{s.text}</p>
                  </div>
                ) : (
                  <div className="ln-stage__cards">
                    <StationCard station={s} index={i} active />
                  </div>
                )}
              </div>
            ))}
            <p className="visually-hidden">{GATE_ALT}</p>
          </section>
        )}

        <LineYard enhanced={enhanced} />
        <SrSummary />
      </main>
    </div>
  );
}
