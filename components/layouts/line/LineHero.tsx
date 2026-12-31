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

/* Line: one continuous sticky picture from hall opening through gate, with
   scroll-driven walk frames, station plates and gate frames, then draft/work/
   decision/career/contact. The scroll position is the only thing that moves
   the picture. Scrolling back plays it backwards. */

const DECISION = decisionById("d-12");

const GATE_STOPPED = "The line has stopped.";
const GATE_MOVING = "You kept going, so it moves.";
/* The arm starts to lift at this frame, so the headline changes with it. */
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

const WALK_FRAMES = 73;
const GATE_FRAMES = 25;
const WALK_KEYFRAMES = [0, 18, 36, 54, 72];

function pad(n: number) { return String(n).padStart(3, "0"); }
function isPhoneSet() { if (typeof window === "undefined") return false; return window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches; }
function saveDataOn() { if (typeof navigator === "undefined") return false; const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection; return !!c?.saveData; }
function drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, w: number, h: number) {
  const iw = img.width, ih = img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function Picture({ station, loading, fetchPriority, className }: { station: { file: string; alt: string }; loading?: "lazy" | "eager"; fetchPriority?: "high" | "low" | "auto"; className?: string }) {
  return (
    <picture className={className}>
      <source media="(max-width: 767px) and (orientation: portrait)" srcSet={`/line/${station.file}-phone.webp`} width={780} height={1688} />
      <img src={`/line/${station.file}-wide.webp`} width={1920} height={1200} alt={station.alt} loading={loading} fetchPriority={fetchPriority} decoding="async" />
    </picture>
  );
}

function SectionHead({ id, children }: { id: string; children: React.ReactNode }) {
  return <div className="ln-sec-head"><h2 id={`${id}-h`}>{children}</h2></div>;
}

export default function LineHero() {
  const [moving, setMoving] = useState(false);
  const [enhanced, setEnhanced] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gateCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gateSectionRef = useRef<HTMLDivElement | null>(null);
  const hallRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  const walkBitmaps = useRef<Map<number, ImageBitmap>>(new Map());
  const gateBitmaps = useRef<Map<number, ImageBitmap>>(new Map());
  const walkLoading = useRef<Set<number>>(new Set());
  const gateLoading = useRef<Set<number>>(new Set());
  const walkTarget = useRef(0);
  const walkShown = useRef(-1);
  const walkRaf = useRef(0);
  const walkVisible = useRef(false);
  const gateRaf = useRef(0);
  const gateCurrent = useRef(0);
  const gateLoaded = useRef(false);
  const inflight = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (saveDataOn()) return;
    setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const hall = hallRef.current;
    if (!canvas || !stage || !hall) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dir = isPhoneSet() ? "walk-phone" : "walk-wide";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };

    const nearestReady = (frame: number) => {
      const fr = Math.round(frame);
      if (walkBitmaps.current.has(fr)) return fr;
      let best = -1; let bestDist = Infinity;
      for (const k of walkBitmaps.current.keys()) { const d = Math.abs(k - fr); if (d < bestDist) { bestDist = d; best = k; } }
      return best;
    };

    const draw = (frame: number) => {
      resize();
      const idx = nearestReady(frame);
      if (idx < 0) return;
      const bmp = walkBitmaps.current.get(idx);
      if (!bmp) return;
      drawCover(ctx, bmp, canvas.width, canvas.height);
      canvas.classList.add("is-ready");
    };

    const pumpQueue: number[] = [];
    const queued = new Set<number>();
    const enqueue = (n: number) => {
      if (n < 0 || n >= WALK_FRAMES) return;
      if (walkBitmaps.current.has(n) || walkLoading.current.has(n) || queued.has(n)) return;
      queued.add(n); pumpQueue.push(n);
    };
    const pump = () => {
      while (inflight.current < 6 && pumpQueue.length > 0) {
        const n = pumpQueue.shift()!; queued.delete(n);
        if (walkBitmaps.current.has(n) || walkLoading.current.has(n)) continue;
        walkLoading.current.add(n); inflight.current++;
        fetch(`/line/${dir}/${pad(n)}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b))
          .then((bmp) => { walkBitmaps.current.set(n, bmp); walkLoading.current.delete(n); inflight.current--; draw(walkShown.current < 0 ? 0 : walkShown.current); scheduleRaf(); pump(); })
          .catch(() => { walkLoading.current.delete(n); inflight.current--; pump(); });
      }
    };
    const loadFrame = (n: number) => { enqueue(n); pump(); };
    const loadGaps = () => {
      const order: number[] = [];
      for (let i = 0; i < WALK_FRAMES; i++) if (!WALK_KEYFRAMES.includes(i)) order.push(i);
      order.sort((a, b) => {
        const da = Math.min(...WALK_KEYFRAMES.map((k) => Math.abs(k - a)));
        const db = Math.min(...WALK_KEYFRAMES.map((k) => Math.abs(k - b)));
        return da - db || a - b;
      });
      for (const n of order) enqueue(n);
      pump();
    };

    const scheduleRaf = () => {
      if (walkRaf.current) return;
      if (!walkVisible.current) return;
      walkRaf.current = requestAnimationFrame(tick);
    };

    const computeTarget = () => {
      const vh = window.innerHeight;
      const hallR = hall.getBoundingClientRect();
      const hallTop = hallR.top + window.scrollY;
      const scroll = window.scrollY;
      const steps = WALK_STATIONS.map((s, i) => ({ frame: s.frame, el: stepRefs.current[i] })).filter((s) => s.el) as { frame: number; el: HTMLDivElement }[];
      if (steps.length === 0) return 0;
      const gateStep = gateSectionRef.current;
      const getHoldRange = (el: HTMLDivElement) => {
        const r = el.getBoundingClientRect();
        const top = r.top + scroll;
        const bottom = top + el.offsetHeight;
        const plate = el.querySelector('.ln-plate-wrap, .ln-gate__overlay') as HTMLElement | null;
        const plateTop = plate ? (plate.getBoundingClientRect().top + scroll) : (top + vh * 0.9);
        const plateH = plate ? plate.offsetHeight : 200;
        // hold starts before plate enters viewport (camera must be still when plate is on screen)
        const holdStart = plateTop - vh + 10;
        // hold ends when plate leaves viewport / step ends
        const holdEnd = bottom - Math.max(20, plateH * 0.15);
        return { holdStart, holdEnd, top, bottom };
      };
      const stepRanges = steps.map((s) => ({ ...s, ...getHoldRange(s.el) }));
      const gateRange = gateStep ? (() => { const r = gateStep.getBoundingClientRect(); const top = r.top + scroll; const bottom = top + gateStep.offsetHeight; return { holdStart: top + vh * 0.45, holdEnd: bottom, top, bottom }; })() : null;

      // Hold at station frame while plate is on screen.
      for (const sr of stepRanges) {
        if (scroll >= sr.holdStart && scroll <= sr.holdEnd) return sr.frame;
      }
      if (gateRange && scroll >= gateRange.holdStart) return 72;

      // Move ranges (camera moves only when no plate on screen).
      const ranges: { start: number; end: number; from: number; to: number }[] = [];
      ranges.push({ start: hallTop, end: stepRanges[0].holdStart, from: 0, to: stepRanges[0].frame });
      for (let i = 0; i < stepRanges.length - 1; i++) {
        ranges.push({ start: stepRanges[i].holdEnd, end: stepRanges[i + 1].holdStart, from: stepRanges[i].frame, to: stepRanges[i + 1].frame });
      }
      if (gateRange) {
        ranges.push({ start: stepRanges[stepRanges.length - 1].holdEnd, end: gateRange.holdStart, from: stepRanges[stepRanges.length - 1].frame, to: 72 });
      }

      for (const rg of ranges) {
        if (scroll >= rg.start && scroll <= rg.end) {
          const span = Math.max(1, rg.end - rg.start);
          const t = Math.min(1, Math.max(0, (scroll - rg.start) / span));
          return rg.from + (rg.to - rg.from) * t;
        }
      }
      if (scroll < ranges[0].start) return 0;
      return 72;
    };

    const tick = () => {
      walkRaf.current = 0;
      const target = walkTarget.current;
      const cur = walkShown.current < 0 ? target : walkShown.current;
      const diff = target - cur;
      const next = Math.abs(diff) < 0.35 ? target : cur + diff * 0.2;
      walkShown.current = next;
      stage.dataset.walkFrame = next.toFixed(1);
      draw(next);
      if (Math.abs(walkTarget.current - walkShown.current) >= 0.35 && walkVisible.current) {
        walkRaf.current = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => { walkTarget.current = computeTarget(); scheduleRaf(); };
    const onResize = () => { resize(); draw(walkShown.current < 0 ? 0 : walkShown.current); onScroll(); };

    const startLoading = () => {
      for (const k of WALK_KEYFRAMES) loadFrame(k);
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
      if (idle) idle(() => loadGaps()); else setTimeout(loadGaps, 60);
      draw(0);
      onScroll();
    };

    // start after load event, in idle time
    if (document.readyState === "complete") {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
      if (idle) idle(startLoading); else setTimeout(startLoading, 0);
    } else {
      window.addEventListener("load", () => {
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
        if (idle) idle(startLoading); else setTimeout(startLoading, 0);
      }, { once: true });
    }

    const io = new IntersectionObserver((entries) => {
      walkVisible.current = entries.some((e) => e.isIntersecting);
      if (walkVisible.current) { resize(); onScroll(); scheduleRaf(); }
    }, { rootMargin: "200px 0px" });
    io.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      if (walkRaf.current) cancelAnimationFrame(walkRaf.current);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [enhanced]);

  // Gate playback
  useEffect(() => {
    if (!enhanced) return;
    const canvas = gateCanvasRef.current;
    const section = gateSectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dir = isPhoneSet() ? "gate-phone" : "gate-wide";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    };
    let near = false;
    const nearestReady = (frame: number) => {
      const f = Math.round(frame);
      if (gateBitmaps.current.has(f)) return f;
      let best = -1; let bestDist = Infinity;
      for (const k of gateBitmaps.current.keys()) { const d = Math.abs(k - f); if (d < bestDist) { bestDist = d; best = k; } }
      return best;
    };
    const draw = (frame: number) => {
      resize();
      const idx = nearestReady(frame); if (idx < 0) return;
      const bmp = gateBitmaps.current.get(idx); if (!bmp) return;
      drawCover(ctx, bmp, canvas.width, canvas.height);
      canvas.classList.toggle("is-ready", near);
    };
    const loadFrame = (n: number) => {
      if (n < 0 || n >= GATE_FRAMES) return;
      if (gateBitmaps.current.has(n) || gateLoading.current.has(n)) return;
      if (inflight.current >= 6) { setTimeout(() => loadFrame(n), 50); return; }
      gateLoading.current.add(n); inflight.current++;
      fetch(`/line/${dir}/${pad(n)}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b))
        .then((bmp) => { gateBitmaps.current.set(n, bmp); gateLoading.current.delete(n); inflight.current--; draw(gateCurrent.current); })
        .catch(() => { gateLoading.current.delete(n); inflight.current--; });
    };
    const ensureLoaded = () => {
      if (gateLoaded.current) return; gateLoaded.current = true;
      [0, 24, 12, 6, 18].forEach(loadFrame);
      setTimeout(() => { for (let i = 0; i < GATE_FRAMES; i++) loadFrame(i); }, 80);
    };
    /* The plate settles first. Then the frames follow the scroll, and the last
       stretch holds the open gate. */
    const target = () => {
      const vh = window.innerHeight;
      const r = section.getBoundingClientRect();
      const from = vh * 0.25;
      const to = r.height - vh * 1.1;
      return Math.min(1, Math.max(0, (-r.top - from) / Math.max(1, to - from))) * (GATE_FRAMES - 1);
    };
    const tick = () => {
      gateRaf.current = 0;
      const goal = target();
      const diff = goal - gateCurrent.current;
      const settled = Math.abs(diff) < 0.2;
      gateCurrent.current = settled ? goal : gateCurrent.current + diff * 0.25;
      section.dataset.gateFrame = String(Math.round(gateCurrent.current));
      setMoving(gateCurrent.current >= GATE_LIFT_FRAME);
      draw(gateCurrent.current);
      if (!settled) gateRaf.current = requestAnimationFrame(tick);
    };
    const onScroll = () => { if (near && !gateRaf.current) gateRaf.current = requestAnimationFrame(tick); };
    const onResize = () => { resize(); draw(gateCurrent.current); onScroll(); };

    const io = new IntersectionObserver((entries) => {
      near = entries[entries.length - 1].isIntersecting;
      if (near) { ensureLoaded(); onScroll(); }
      else canvas.classList.remove("is-ready");
    }, { rootMargin: "200px 0px" });
    io.observe(section);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("line-gate-near", ensureLoaded);
    return () => {
      if (gateRaf.current) cancelAnimationFrame(gateRaf.current);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("line-gate-near", ensureLoaded);
    };
  }, [enhanced]);

  // load gate frames when station 3 reached (scroll proxy)
  useEffect(() => {
    if (!enhanced) return;
    const onScroll = () => {
      const el = stepRefs.current[2];
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.2) {
        // trigger gate load by dispatching no-op; ensureLoaded is in gate effect
        window.dispatchEvent(new CustomEvent("line-gate-near"));
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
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
        <section className={`ln-stage${enhanced ? " is-enhanced" : ""}`} ref={stageRef} aria-label="The hall">
          <div className="ln-stage__sticky" aria-hidden="true">
            <Picture station={{ file: "open", alt: "A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." }} fetchPriority="high" className="ln-stage__open" />
            <canvas ref={canvasRef} className="ln-stage__canvas" />
            <canvas ref={gateCanvasRef} className="ln-gate__canvas" />
          </div>
          <div className="ln-stage__steps">
            <div id="line-hall" className="ln-stage__step ln-stage__step--hall" ref={hallRef}>
              <div className="ln-hall__copy">
                <div className="ln-inner">
                  <h1>{IDENTITY.name}</h1>
                  <p className="ln-hall__role">{IDENTITY.method}</p>
                </div>
              </div>
            </div>

            <div className="ln-walk-steps">
              {WALK_STATIONS.map((s, i) => (
                <div key={s.id} className="ln-stage__step ln-stage__step--station" data-step={i} ref={(el) => { stepRefs.current[i] = el; }}>
                  {enhanced ? null : <Picture station={s} loading="lazy" className="ln-step__still" />}
                  <div id={i === 0 ? "line-belt" : undefined} className={`ln-plate-wrap ${i % 2 === 0 ? "is-left" : "is-right"}`}>
                    <div className="ln-plate">
                      {i === 0 ? <p className="ln-plate__note">The sequence is an illustration.</p> : null}
                      <p className="ln-plate__name">{s.name}</p>
                      <p className="ln-plate__title">{s.title}</p>
                      <p className="ln-plate__text">{s.text}</p>
                    </div>
                  </div>
                  <p className="visually-hidden">{s.alt}</p>
                </div>
              ))}
            </div>

            <div className="ln-stage__step ln-stage__step--gate" ref={gateSectionRef}>
              {enhanced ? null : <Picture station={WALK_STATIONS[3]} loading="lazy" className="ln-step__still" />}
              <div id="line-gate" className="ln-gate__overlay">
                <div className="ln-gate__plate">
                  <h2 id="line-gate-h" className="visually-hidden">The gate</h2>
                  <p className="ln-gate__headline">
                    <span className="ln-gate__headline-sizer" aria-hidden="true">{GATE_MOVING}</span>
                    <span className="ln-gate__headline-live">{moving ? GATE_MOVING : GATE_STOPPED}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Draft controls, always visible. */}
        <section id="line-draft" className="ln-draft">
          <div className="ln-draft__media">
            <Picture station={DRAFT_STATION} loading="lazy" />
            <div className="ln-draft__overlay">
              <div className="ln-plate ln-draft__plate">
                <p className="ln-plate__name">{DRAFT_STATION.name}</p>
                <p className="ln-plate__title">{DRAFT_STATION.title}</p>
                <p className="ln-plate__text">{DRAFT_STATION.text}</p>
              </div>
            </div>
          </div>
        </section>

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
