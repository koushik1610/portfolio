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

/* Line round 3: opening picture, scroll-driven canvas walk (frames 000-072),
   and gate playback on the same visual (frames 000-024). */

const DECISION = decisionById("d-12");

const GATE_HEADLINE: Record<string, string> = {
  stopped: "The line has stopped.",
  moving: "The line moves.",
  sentBack: "Sent back. The line waits.",
};

type GateState = "stopped" | "moving" | "sentBack";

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

function pad(n: number) {
  return String(n).padStart(3, "0");
}

function isPhoneSet() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches;
}

function saveDataOn() {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}

function drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, w: number, h: number) {
  const iw = img.width;
  const ih = img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function Picture({
  station,
  loading,
  fetchPriority,
  className,
}: {
  station: { file: string; alt: string };
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
}) {
  return (
    <picture className={className}>
      <source
        media="(max-width: 767px) and (orientation: portrait)"
        srcSet={`/line/${station.file}-phone.webp`}
        width={780}
        height={1688}
      />
      <img
        src={`/line/${station.file}-wide.webp`}
        width={1920}
        height={1200}
        alt={station.alt}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
      />
    </picture>
  );
}

function SectionHead({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="ln-sec-head">
      <h2 id={`${id}-h`}>{children}</h2>
    </div>
  );
}

export default function LineHero() {
  const [gate, setGate] = useState<GateState>("stopped");
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(0);
  const [gateFrame, setGateFrame] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const walkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gateCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const walkSectionRef = useRef<HTMLElement | null>(null);
  const gateSectionRef = useRef<HTMLElement | null>(null);

  const walkBitmaps = useRef<Map<number, ImageBitmap>>(new Map());
  const gateBitmaps = useRef<Map<number, ImageBitmap>>(new Map());
  const walkLoading = useRef<Set<number>>(new Set());
  const gateLoading = useRef<Set<number>>(new Set());
  const walkTarget = useRef(0);
  const walkShown = useRef(0);
  const walkRaf = useRef(0);
  const walkVisible = useRef(false);
  const gateRaf = useRef(0);
  const gateCurrent = useRef(0);
  const gatePlaying = useRef<null | { from: number; to: number; start: number; dur: number }>(null);
  const gateVisible = useRef(false);
  const gateLoaded = useRef(false);
  const inflight = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (saveDataOn()) return;
    setEnhanced(true);
  }, []);

  // Walk canvas logic
  useEffect(() => {
    if (!enhanced) return;
    const canvas = walkCanvasRef.current;
    const section = walkSectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dir = isPhoneSet() ? "walk-phone" : "walk-wide";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const nearestReady = (frame: number) => {
      if (walkBitmaps.current.has(frame)) return frame;
      let best = -1;
      let bestDist = Infinity;
      for (const k of walkBitmaps.current.keys()) {
        const d = Math.abs(k - frame);
        if (d < bestDist) { bestDist = d; best = k; }
      }
      return best;
    };

    const draw = (frame: number) => {
      resize();
      const idx = nearestReady(Math.round(frame));
      if (idx < 0) return;
      const bmp = walkBitmaps.current.get(idx);
      if (!bmp) return;
      drawCover(ctx, bmp, canvas.width, canvas.height);
    };

    const pumpQueue: number[] = [];
    const queued = new Set<number>();
    const enqueue = (n: number) => {
      if (n < 0 || n >= WALK_FRAMES) return;
      if (walkBitmaps.current.has(n) || walkLoading.current.has(n) || queued.has(n)) return;
      queued.add(n);
      pumpQueue.push(n);
    };

    const pump = () => {
      while (inflight.current < 6 && pumpQueue.length > 0) {
        const n = pumpQueue.shift()!;
        queued.delete(n);
        if (walkBitmaps.current.has(n) || walkLoading.current.has(n)) continue;
        walkLoading.current.add(n);
        inflight.current++;
        fetch(`/line/${dir}/${pad(n)}.webp`)
          .then((r) => r.blob())
          .then((b) => createImageBitmap(b))
          .then((bmp) => {
            walkBitmaps.current.set(n, bmp);
            walkLoading.current.delete(n);
            inflight.current--;
            draw(walkShown.current);
            scheduleRaf();
            pump();
          })
          .catch(() => {
            walkLoading.current.delete(n);
            inflight.current--;
            pump();
          });
      }
    };

    const loadFrame = (n: number) => { enqueue(n); pump(); };

    const loadGaps = () => {
      // load in order of distance from keyframes
      const order: number[] = [];
      for (let i = 0; i < WALK_FRAMES; i++) {
        if (!WALK_KEYFRAMES.includes(i)) order.push(i);
      }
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

    const tick = () => {
      walkRaf.current = 0;
      const target = walkTarget.current;
      const cur = walkShown.current;
      const diff = target - cur;
      const next = Math.abs(diff) < 0.35 ? target : cur + diff * 0.2;
      walkShown.current = next;
      draw(next);
      if (Math.abs(walkTarget.current - walkShown.current) >= 0.35 && walkVisible.current) {
        walkRaf.current = requestAnimationFrame(tick);
      }
    };

    const computeTarget = () => {
      // scroll progress across the whole walk section: 0 -> 72
      const r = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      if (total <= 0) return 0;
      const scrolled = Math.min(Math.max(-r.top, 0), total);
      const p = scrolled / total;
      // map progress to frame 0..72 with holds around stations
      // Each station is a quarter of the scroll; hold middle 40%, move in rest.
      // 4 stations => 5 segments: 0->18, 18->36, 36->54, 54->72
      const segments = [0, 18, 36, 54, 72];
      const segCount = 4;
      const segP = p * segCount;
      const segIndex = Math.min(segCount - 1, Math.floor(segP));
      const local = segP - segIndex;
      const from = segments[segIndex];
      const to = segments[segIndex + 1];
      // 0.0-0.3: ease from segments[i] to segments[i+1], 0.3-1.0: hold at segments[i+1]
      let frame = from;
      if (local <= 0.3) {
        const tt = local / 0.3;
        frame = from + (to - from) * tt;
      } else {
        frame = to;
      }
      return Math.max(0, Math.min(72, frame));
    };

    const onScroll = () => {
      walkTarget.current = computeTarget();
      scheduleRaf();
    };

    // load keyframes after first paint
    const id = window.requestAnimationFrame(() => {
      for (const k of WALK_KEYFRAMES) loadFrame(k);
      // load gaps after keyframes queued
      setTimeout(loadGaps, 60);
      draw(0);
      onScroll();
    });

    const io = new IntersectionObserver((entries) => {
      walkVisible.current = entries.some((e) => e.isIntersecting);
      if (walkVisible.current) { resize(); onScroll(); scheduleRaf(); }
    }, { rootMargin: "200px 0px" });
    io.observe(section);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { resize(); draw(walkShown.current); });

    return () => {
      window.cancelAnimationFrame(id);
      if (walkRaf.current) cancelAnimationFrame(walkRaf.current);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [enhanced]);

  // IntersectionObserver for active plate (for non-canvas fallback / aria state)
  useEffect(() => {
    if (!enhanced) return;
    const seen = new Map<Element, number>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const idx = Number((e.target as HTMLElement).dataset.step);
          if (e.isIntersecting) seen.set(e.target, idx);
          else seen.delete(e.target);
        }
        if (seen.size > 0) {
          const mid = window.innerHeight / 2;
          let best = active;
          let bestDist = Infinity;
          for (const [el, idx] of seen) {
            const r = (el as HTMLElement).getBoundingClientRect();
            const center = r.top + r.height / 2;
            const dist = Math.abs(center - mid);
            if (dist < bestDist) { bestDist = dist; best = idx; }
          }
          setActive(best);
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75], rootMargin: "-10% 0px -10% 0px" }
    );
    for (const el of stepRefs.current) if (el) obs.observe(el);
    return () => obs.disconnect();
  }, [enhanced, active]);

  // Gate canvas + playback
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

    const nearestReady = (frame: number) => {
      const f = Math.round(frame);
      if (gateBitmaps.current.has(f)) return f;
      let best = -1; let bestDist = Infinity;
      for (const k of gateBitmaps.current.keys()) { const d = Math.abs(k - f); if (d < bestDist) { bestDist = d; best = k; } }
      return best;
    };

    const draw = (frame: number) => {
      resize();
      const idx = nearestReady(frame);
      if (idx < 0) return;
      const bmp = gateBitmaps.current.get(idx);
      if (!bmp) return;
      drawCover(ctx, bmp, canvas.width, canvas.height);
    };

    const loadFrame = (n: number) => {
      if (n < 0 || n >= GATE_FRAMES) return;
      if (gateBitmaps.current.has(n) || gateLoading.current.has(n)) return;
      if (inflight.current >= 6) { setTimeout(() => loadFrame(n), 50); return; }
      gateLoading.current.add(n); inflight.current++;
      fetch(`/line/${dir}/${pad(n)}.webp`)
        .then((r) => r.blob()).then((b) => createImageBitmap(b))
        .then((bmp) => { gateBitmaps.current.set(n, bmp); gateLoading.current.delete(n); inflight.current--; draw(gateCurrent.current); })
        .catch(() => { gateLoading.current.delete(n); inflight.current--; });
    };

    const ensureLoaded = () => {
      if (gateLoaded.current) return;
      gateLoaded.current = true;
      // load key frames first, then all
      [0, 24, 12, 6, 18].forEach(loadFrame);
      setTimeout(() => { for (let i = 0; i < GATE_FRAMES; i++) loadFrame(i); }, 80);
    };

    const stopRaf = () => { if (gateRaf.current) { cancelAnimationFrame(gateRaf.current); gateRaf.current = 0; } };
    const tick = (now: number) => {
      gateRaf.current = 0;
      const p = gatePlaying.current;
      if (!p) { draw(gateCurrent.current); return; }
      const t = Math.min(1, (now - p.start) / p.dur);
      const frame = p.from + (p.to - p.from) * t;
      gateCurrent.current = frame;
      setGateFrame(Math.round(frame));
      (window as unknown as { __lineGateFrame?: number }).__lineGateFrame = Math.round(frame);
      draw(frame);
      if (t < 1) { gateRaf.current = requestAnimationFrame(tick); }
      else { gatePlaying.current = null; gateCurrent.current = p.to; setGateFrame(p.to); (window as unknown as { __lineGateFrame?: number }).__lineGateFrame = p.to; draw(p.to); }
    };

    const playTo = (to: number, dur: number) => {
      ensureLoaded();
      const from = gateCurrent.current;
      gatePlaying.current = { from, to, start: performance.now(), dur };
      stopRaf();
      gateRaf.current = requestAnimationFrame(tick);
    };

    (window as unknown as { __lineGatePlay?: (to: number, dur: number) => void }).__lineGatePlay = playTo;
    (window as unknown as { __lineGateFrame?: number }).__lineGateFrame = Math.round(gateCurrent.current);

    const onGate = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string }>).detail;
      if (detail.action === "approve") playTo(24, 1400);
      else if (detail.action === "sendback") playTo(0, 900);
    };
    window.addEventListener("line-gate", onGate);

    const io = new IntersectionObserver((entries) => {
      gateVisible.current = entries.some((e) => e.isIntersecting);
      if (gateVisible.current) { resize(); draw(gateCurrent.current); }
    }, { rootMargin: "200px 0px" });
    io.observe(section);

    // preload gate frames when station 3 reached
    const onStation = () => { if (active >= 2) ensureLoaded(); };
    onStation();

    // also load frame 0 immediately when gate section near viewport
    const io2 = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { ensureLoaded(); loadFrame(0); draw(0); }
    }, { rootMargin: "400px 0px" });
    io2.observe(section);

    window.addEventListener("resize", () => { resize(); draw(gateCurrent.current); });
    draw(0);

    return () => { stopRaf(); io.disconnect(); io2.disconnect(); window.removeEventListener("line-gate", onGate); };
  }, [enhanced, active]);

  const onApprove = () => {
    setGate("moving");
    if (enhanced) window.dispatchEvent(new CustomEvent("line-gate", { detail: { action: "approve" } }));
    else setGateFrame(24);
  };
  const onSendBack = () => {
    setGate("sentBack");
    if (enhanced) window.dispatchEvent(new CustomEvent("line-gate", { detail: { action: "sendback" } }));
    else setGateFrame(0);
  };

  // for reduced motion / non-enhanced, expose frame state
  useEffect(() => {
    (window as unknown as { __lineGateFrame?: number }).__lineGateFrame = gateFrame;
  }, [gateFrame]);

  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />
      <header className="ln-bar">
        <a href="#line-main" className="ln-mark">
          {IDENTITY.name.split(" ")[0]}
        </a>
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
          <a className="sc-askjump" href="#line-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("line-main")}>
        {/* Section 1: the hall opening picture. */}
        <section id="line-hall" className="ln-hall">
          <Picture
            station={{ file: "open", alt: "A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." }}
            fetchPriority="high"
            className="ln-hall__pic"
          />
          <div className="ln-hall__copy">
            <div className="ln-inner">
              <h1>{IDENTITY.name}</h1>
              <p className="ln-hall__role">{IDENTITY.method}</p>
            </div>
          </div>
        </section>

        {/* Section 2: the walk, stations 1-4. */}
        <section id="line-belt" className={`ln-walk${enhanced ? " is-enhanced" : ""}`} aria-label="The belt" ref={walkSectionRef}>
          <div className="ln-walk__frame" aria-hidden="true">
            <canvas ref={walkCanvasRef} className="ln-walk__canvas" />
            {WALK_STATIONS.map((s, i) => (
              <div key={s.id} className={`ln-walk__slide${active === i ? " is-active" : ""}`}>
                <Picture station={s} loading={i === 0 ? "eager" : "lazy"} />
              </div>
            ))}
          </div>
          <div className="ln-walk__steps">
            {WALK_STATIONS.map((s, i) => (
              <div
                key={s.id}
                className="ln-walk__step"
                data-step={i}
                ref={(el) => { stepRefs.current[i] = el; }}
              >
                <div className="ln-walk__step-media">
                  <Picture station={s} loading={i === 0 ? "eager" : "lazy"} />
                </div>
                <div className={`ln-walk__plate-wrap ${i % 2 === 0 ? "is-left" : "is-right"}`}>
                  <div className="ln-walk__plate">
                    {i === 0 ? <p className="ln-walk__note">The sequence is an illustration.</p> : null}
                    <p className="ln-walk__stage-name">{s.name}</p>
                    <p className="ln-walk__stage-title">{s.title}</p>
                    <p className="ln-walk__stage-text">{s.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: the gate. */}
        <section id="line-gate" className={`ln-gate${enhanced ? " is-enhanced" : ""}`} ref={gateSectionRef} data-gate-frame={gateFrame}>
          <div className="ln-gate__media" aria-hidden="true">
            <canvas ref={gateCanvasRef} className="ln-gate__canvas" />
            <picture className="ln-gate__fallback-pic">
              <source media="(max-width: 767px) and (orientation: portrait)" srcSet={`/line/gate-phone/${gateFrame >= 24 ? "024" : "000"}.webp`} width={780} height={1688} />
              <img src={`/line/gate-wide/${gateFrame >= 24 ? "024" : "000"}.webp`} width={1920} height={1200} alt="A yellow gate arm is down across a conveyor belt. A desk lamp lights a clipboard beside an empty stool." loading="lazy" decoding="async" />
            </picture>
          </div>
          <div className="ln-gate__overlay">
            <div className="ln-gate__plate">
              <h2 id="line-gate-h" className="visually-hidden">The gate</h2>
              <p className="ln-gate__headline" aria-live="polite">
                <span className="ln-gate__headline-sizer" aria-hidden="true">Sent back. The line waits.</span>
                <span className="ln-gate__headline-live">{GATE_HEADLINE[gate]}</span>
              </p>
              <div className="ln-gate__btns">
                <button
                  type="button"
                  className="ln-btn ln-btn--main"
                  aria-pressed={gate === "moving"}
                  onClick={onApprove}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="ln-btn"
                  aria-pressed={gate === "sentBack"}
                  onClick={onSendBack}
                >
                  Send back
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: draft controls, always visible. */}
        <section id="line-draft" className="ln-draft">
          <div className="ln-draft__media">
            <Picture station={DRAFT_STATION} loading="lazy" />
          </div>
          <div className="ln-inner ln-draft__plate-wrap">
            <div className="ln-walk__plate ln-draft__plate">
              <p className="ln-walk__stage-name">{DRAFT_STATION.name}</p>
              <p className="ln-walk__stage-title">{DRAFT_STATION.title}</p>
              <p className="ln-walk__stage-text">{DRAFT_STATION.text}</p>
            </div>
          </div>
        </section>

        {/* Section 5: the work rows. */}
        <section id="line-work" className="ln-work">
          <div className="ln-inner">
            <SectionHead id="line-work">Work</SectionHead>
            <ol className="ln-work__list">
              {PROJECTS.map((p) => (
                <li key={p.id} className="ln-work__row">
                  <div className="ln-work__fig">
                    {p.stat ? (
                      <>
                        <strong>{p.stat.value}</strong>
                        <span>{p.statLabel ?? p.stat.label}</span>
                      </>
                    ) : null}
                  </div>
                  <div className="ln-work__body">
                    <h3>{p.name}</h3>
                    <p>{p.prose.medium}</p>
                  </div>
                  <div className="ln-work__meta">
                    <span>{STATUS_LABEL[p.status]}</span>
                    <span>{p.stack.join(", ")}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Section 6: one decision. */}
        <section id="line-decision" className="ln-decision">
          <div className="ln-inner">
            <SectionHead id="line-decision">One decision</SectionHead>
            <div className="ln-decision__grid">
              <div className="ln-decision__left">
                <h3>{DECISION.title}</h3>
                <p>{DECISION.problem}</p>
              </div>
              <div className="ln-decision__right">
                <p className="ln-decision__choice-label">I chose</p>
                <p className="ln-decision__choice">{DECISION.decided}</p>
                <p className="ln-decision__rejected-label">I turned down</p>
                <p className="ln-decision__rejected">{DECISION.rejected}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: the career. */}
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

        {/* Section 8: contact. */}
        <section id="line-contact" className="ln-contact">
          <div className="ln-inner">
            <SectionHead id="line-contact">Contact</SectionHead>
            <p className="ln-contact__email">
              <a href={EMAIL_HREF}>{EMAIL}</a>
            </p>
            <ul className="ln-contact__list">
              {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                <li key={c.k}>
                  <ContactLabel k={c.k} />
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {c.v}
                  </a>
                </li>
              ))}
              <li>
                <a href="/experiments/">Experiments</a>
              </li>
            </ul>
            <CtaRow />
            <CopyEmail />
            <p className="ln-contact__avail">{AVAILABILITY}</p>
            <AskAI id="line-ask" />
            <p className="ln-colophon">
              {IDENTITY.name}, {CONTENT_REVISION.label}
            </p>
          </div>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
