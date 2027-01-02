"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import "./styles.css";
import { IDENTITY, EMAIL, EMAIL_HREF, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import type { Project } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import {
  KEYS, TRAVEL_SVH, SHEET_BOX, TERM_BOX, SHEET_COUNT,
  anchorsSvh, clamp, coverOf, ease, fitPoints, firstAlpha, forwardRect, geomAt, heroAlpha, homography,
  lerpQuad, liftAt, logAlpha, mapBox, mapQuad, sceneAt, sheetS, sheetT, sheetUnionBox, turnedQuad, typedAt, wallPoints,
} from "./travel";
import type { Kind, Rect, Shape, StudioPath } from "./travel";

/* Studio: one room at night. The scroll walks the camera from the desk to the
   wall terminal, along six pinned sheets, back to the terminal and out again.
   Every position comes from the scroll offset and path.json, so the same offset
   gives the same picture and text in both directions. */

const DECISION = decisionById("experiment");
const [FIRST, LAST] = IDENTITY.name.split(" ");

/* ── Terminal text. The commands are labels; the answers are the site's facts. */
type Tone = "cmd" | "out" | "warn" | "gap";
const TRANSCRIPT: ReadonlyArray<{ tone: Tone; text: string }> = [
  { tone: "cmd", text: "$ whoami" },
  { tone: "out", text: `${FIRST}, ${IDENTITY.shortTitle.toLowerCase()}` },
  { tone: "out", text: IDENTITY.employer },
  { tone: "gap", text: "" },
  { tone: "cmd", text: "$ scope --aws" },
  { tone: "out", text: `${STATS.awsDetectionScope.value} ${STATS.awsDetectionScope.label}` },
  { tone: "out", text: `${STATS.signatures.value} ${STATS.signatures.label}` },
  { tone: "gap", text: "" },
  { tone: "cmd", text: "$ agents --look-up rules" },
  /* PROJECTS["security-mcp"]: 0 of 24 sessions at first, 32 of 33 with the team's final design. */
  { tone: "warn", text: "first test    0 of 24 sessions" },
  { tone: "out", text: "final design  32 of 33 sessions" },
];

function Transcript({ live }: { live: boolean }) {
  return (
    <div className="st-term__first" data-first="">
      {TRANSCRIPT.map((l, i) => (
        <p key={i} className={`is-${l.tone}`}>{live ? <span data-line={i}>{l.text}</span> : l.text || "\u00a0"}</p>
      ))}
    </div>
  );
}

function Log() {
  return (
    <div className="st-log" data-log="">
      <p className="is-cmd">$ decide</p>
      <p className="is-cream">{DECISION.title}</p>
      <p className="is-label">I chose</p>
      <p className="is-out">{DECISION.decided}</p>
      <p className="is-label">I turned down</p>
      <p className="is-warn">{DECISION.rejected}</p>
      <p className="is-label">The cost</p>
      <p className="is-out">{DECISION.cost}</p>
      <p className="is-gap">{"\u00a0"}</p>
      <p className="is-cmd">$ history</p>
      {CAREER.map((r) => (
        <div key={r.id} className="st-log__role">
          <p className="is-label">{period(r.period)}</p>
          <p className="is-out">{r.title}</p>
          <p className="is-cream">{r.org}</p>
          <p className="is-note">{r.note}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Sheets. Three layouts, so two neighbours never match. */
const LAYOUT = ["figure", "title", "ledger", "title", "figure", "plain"] as const;
/* The card as it hangs on the wall: the same 600 by 760 drawing as in the frames.
   A sheet leaves and comes back with this face, so it never jumps. */
function WallFace({ project, shape }: { project: Project; shape: Shape }) {
  const box = SHEET_BOX[shape];
  return (
    <div className="st-face" style={{ transform: `scale(${box.w / 600}, ${box.h / 760})` }}>
      <p>{project.stat?.value}</p>
      <p>{project.shortName}</p>
    </div>
  );
}

/* The angle of each sheet when it is in front, in degrees. */
const TURN = [-0.9, 0.7, -0.5, 1, -0.7, 0.6];

function SheetBody({ project, index }: { project: Project; index: number }) {
  const figure = project.stat ? (
    <p className="st-sheet__fig"><strong>{project.stat.value}</strong><span>{project.statLabel ?? project.stat.label}</span></p>
  ) : null;
  return (
    <div className={`st-sheet__in is-${LAYOUT[index]}`}>
      {figure}
      <h3>{project.name}</h3>
      <p className="st-sheet__text">{project.prose.medium}</p>
      <p className="st-sheet__meta"><span>{STATUS_LABEL[project.status]}</span><span>{project.stack.join(", ")}</span></p>
    </div>
  );
}

/* ── The moving text again, in reading order, for a screen reader. The pinned
   scene is hidden from it, so each sentence is announced once. */
function SpokenSection({ id, top, title, children }: { id: string; top: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="st-anchor" style={{ top: `${top.toFixed(1)}svh` }} aria-labelledby={`${id}-h`}>
      <div className="visually-hidden"><h2 id={`${id}-h`}>{title}</h2>{children}</div>
    </section>
  );
}

function SpokenProjects() {
  return PROJECTS.slice(0, SHEET_COUNT).map((p) => (
    <div key={p.id}>
      <h3>{p.name}</h3>
      {p.stat ? <p>{p.stat.value} {p.statLabel ?? p.stat.label}</p> : null}
      <p>{p.prose.medium}</p>
      <p>{STATUS_LABEL[p.status]}. {p.stack.join(", ")}</p>
    </div>
  ));
}

function SpokenDecision() {
  return (
    <>
      <h3>{DECISION.title}</h3>
      <p>I chose: {DECISION.decided}</p>
      <p>I turned down: {DECISION.rejected}</p>
      <p>The cost: {DECISION.cost}</p>
    </>
  );
}

function SpokenCareer() {
  return <ol>{CAREER.map((r) => <li key={r.id}><h3>{r.title}</h3><p>{r.org}, {period(r.period)}</p><p>{r.note}</p></li>)}</ol>;
}

/* ── How this visitor gets the page ──────────────────────────────────────── */
interface Mode { enhanced: boolean; kind: Kind; shape: Shape }

const PHONE_QUERY = "(max-aspect-ratio: 23/20)";
const SHORT_QUERY = "(max-height: 559px)";

function readMode(): Mode {
  if (typeof window === "undefined") return { enhanced: false, kind: "wide", shape: "wide" };
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData;
  const kind: Kind = window.matchMedia(PHONE_QUERY).matches ? "phone" : "wide";
  return { enhanced: !still, kind, shape: kind === "wide" && window.matchMedia(SHORT_QUERY).matches ? "short" : kind };
}

const frameFile = (kind: Kind, n: number) => `/studio/${kind}/${String(n).padStart(3, "0")}.webp`;

function Still({ stop, alt, eager }: { stop: "open" | "sheets" | "close"; alt: string; eager?: boolean }) {
  return (
    <picture className="st-still">
      <source media={PHONE_QUERY} srcSet={frameFile("phone", KEYS.phone[stop])} width={1170} height={2532} />
      <img src={frameFile("wide", KEYS.wide[stop])} width={1920} height={1200} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
    </picture>
  );
}

const ALT = {
  open: `An ink drawing of ${FIRST} typing at a desk in a dark studio. A terminal and six paper sheets hang on the wall behind.`,
  sheets: "Six paper sheets pinned to the studio wall, one for each project.",
  close: `The same desk at the end of the night, with one lamp on the drawing of ${FIRST}.`,
};

/* Compressed frames stay in memory. Only the ones around the camera are decoded. */
const HALF_WINDOW = 7;
const MAX_DECODED = 18;
const AHEAD = 45;

function useStudio(mode: Mode) {
  const stageRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const { enhanced, kind, shape } = mode;

  useEffect(() => {
    const stage = stageRef.current, pin = pinRef.current, canvas = canvasRef.current, hero = heroRef.current;
    if (!enhanced || !stage || !pin || !canvas || !hero) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const poster = pin.querySelector<HTMLElement>("[data-poster]")!;
    const term = pin.querySelector<HTMLElement>("[data-term]")!;
    const first = pin.querySelector<HTMLElement>("[data-first]")!;
    const log = pin.querySelector<HTMLElement>("[data-log]")!;
    const logWindow = log.parentElement!;
    const dim = pin.querySelector<HTMLElement>("[data-dim]")!;
    const lines = [...first.querySelectorAll<HTMLElement>("[data-line]")];
    const sheets = [...pin.querySelectorAll<HTMLElement>("[data-sheet]")];
    const termBox = TERM_BOX[kind], sheetBox = SHEET_BOX[shape];

    let alive = true, raf = 0, measured = false, centre = 0, peak = 0, last = Number.NaN;
    let path: StudioPath | null = null;
    let vw = 1, vh = 1, travel = 1, lift = 0, logRun = 0;
    let rests: Rect[] = [];
    const blobs = new Map<number, Blob>();
    const bitmaps = new Map<number, ImageBitmap>();
    const decoding = new Set<number>();
    const asked = new Set<number>();
    const queue: number[] = [];
    let fetching = 0;

    const measure = () => {
      measured = true;
      vw = pin.clientWidth;
      vh = pin.clientHeight;
      travel = Math.max(1, stage.offsetHeight - vh);
      const size = path?.size ?? (kind === "phone" ? [1170, 2532] : [1920, 1200]);
      /* No sharper than the frames themselves: a bigger canvas costs memory and shows nothing more. */
      const scale = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, size[0] / vw, size[1] / vh));
      const w = Math.round(vw * scale), h = Math.round(vh * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      /* On a phone the opening words need the foot of the picture. Lift the room
         until the desk ends where the words begin. */
      const cover = coverOf(vw, vh, size[0], size[1]);
      const words = hero.firstElementChild as HTMLElement;
      lift = kind === "phone" ? clamp(cover.oy + cover.dh * 0.875 - (vh - words.offsetHeight), 0, vh * 0.3) : 0;
      logRun = Math.max(0, log.offsetHeight - logWindow.clientHeight);
      if (path) {
        const p = path;
        rests = sheets.map((_, i) => forwardRect(shape, i, vw, vh, mapBox(sheetUnionBox(p, i), cover)));
      }
    };

    const draw = (p: StudioPath, frame: number, offsetY: number) => {
      let near = -1;
      /* Halfway between two frames the lower one wins, so the order of arrival never shows. */
      for (const n of bitmaps.keys()) {
        const d = Math.abs(n - frame) - Math.abs(near - frame);
        if (near < 0 || d < -1e-6 || (d < 1e-6 && n < near)) near = n;
      }
      if (near < 0) return false;
      const bmp = bitmaps.get(near)!;
      const s = canvas.width / vw;
      const cover = coverOf(vw, vh, bmp.width, bmp.height);
      const fit = fitPoints(wallPoints(p.frames[near]), wallPoints(geomAt(p, frame)));
      const x = cover.ox * s, y = (cover.oy + offsetY) * s, w = cover.dw * s, h = cover.dh * s;
      if (offsetY < 0) { ctx.fillStyle = "#0b0d0f"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      /* The frame itself first, so the moved copy never uncovers an empty edge. */
      ctx.drawImage(bmp, x, y, w, h);
      if (Math.abs(frame - near) > 0.001) ctx.drawImage(bmp, x + fit.tx * w, y + fit.ty * h, w * fit.k, h * fit.k);
      return true;
    };

    const apply = () => {
      raf = 0;
      if (!alive) return;
      if (!measured) measure();
      const p = clamp(-stage.getBoundingClientRect().top / travel);
      if (!path) {
        poster.style.transform = `translateY(${-lift}px)`;
        return;
      }
      const keys = path.keys;
      const scene = sceneAt(p, keys);
      const { frame } = scene;
      centre = frame;
      pump();
      load();

      const offsetY = -lift * liftAt(frame);
      poster.style.transform = `translateY(${offsetY}px)`;
      if (draw(path, frame, offsetY)) stage.dataset.ready = "true";
      if (p === last) return;
      last = p;
      stage.dataset.frame = frame.toFixed(2);

      const cover = coverOf(vw, vh, path.size[0], path.size[1]);
      cover.oy += offsetY;
      const geom = geomAt(path, frame);

      const a = heroAlpha(frame);
      hero.style.opacity = a.toFixed(3);
      hero.style.visibility = a > 0 ? "visible" : "hidden";

      term.style.transform = homography(mapQuad(geom.screen, cover), termBox.w, termBox.h);
      const a1 = firstAlpha(frame, keys), a2 = logAlpha(frame, keys);
      first.style.opacity = a1.toFixed(3);
      logWindow.style.opacity = a2.toFixed(3);
      for (let i = 0; i < lines.length; i++) {
        const shown = Math.round(typedAt(frame, i) * TRANSCRIPT[i].text.length);
        lines[i].style.clipPath = `inset(-10% ${(100 - (shown / Math.max(1, TRANSCRIPT[i].text.length)) * 100).toFixed(2)}% -10% 0)`;
      }
      log.style.transform = `translateY(${(-logRun * scene.log).toFixed(2)}px)`;

      const s = sheetS(scene.u);
      let light = 0;
      for (let i = 0; i < sheets.length; i++) {
        const t = sheetT(i, s);
        const el = sheets[i];
        light = Math.max(light, t);
        el.style.visibility = t > 0 ? "visible" : "hidden";
        if (t <= 0) continue;
        /* In front, the sheet keeps a slow drift, so the scroll always moves it. */
        const local = clamp(s - i, -0.2, 1.2) - 0.5;
        const rest = rests[i];
        const slack = Math.max(6, (vh - rest.h) * 0.16);
        const front = turnedQuad({ ...rest, y: rest.y - local * slack }, TURN[i] * (1 - local));
        el.style.transform = homography(lerpQuad(mapQuad(geom.sheets[i], cover), front, t), sheetBox.w, sheetBox.h);
        el.style.opacity = clamp(t / 0.015).toFixed(3);
        el.style.filter = t < 0.5 ? `brightness(${(0.84 + 0.32 * t).toFixed(3)})` : "";
        el.style.zIndex = String(s - i < 0.5 ? 20 - i : 10 - i);
        el.style.setProperty("--face", (1 - ease(clamp((t - 0.2) / 0.35))).toFixed(3));
        el.style.setProperty("--body", ease(clamp((t - 0.45) / 0.4)).toFixed(3));
      }
      dim.style.opacity = light.toFixed(3);
    };

    const schedule = () => { if (alive && !raf) raf = requestAnimationFrame(apply); };

    /* Nearest to the camera first. Every twelfth frame comes early, so a jump in
       the page has a picture to start from. Far frames wait until they are near. */
    const turnOf = (n: number) => { const d = Math.abs(n - centre); return n % 12 === 0 ? Math.min(d, 20) : d; };
    const load = () => {
      while (alive && fetching < 6 && queue.length) {
        let pick = 0;
        for (let i = 1; i < queue.length; i++) if (turnOf(queue[i]) < turnOf(queue[pick])) pick = i;
        if (turnOf(queue[pick]) > AHEAD) return;
        const [n] = queue.splice(pick, 1);
        fetching++;
        fetch(frameFile(kind, n))
          .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
          .then((b) => { blobs.set(n, b); })
          .catch(() => { if (!asked.has(n)) { asked.add(n); queue.push(n); } })
          .finally(() => { fetching--; if (alive) { pump(); load(); } });
      }
    };

    const pump = () => {
      const c = Math.round(centre);
      for (const [n, bmp] of bitmaps) if (Math.abs(n - c) > HALF_WINDOW && bitmaps.size > 1) { bmp.close(); bitmaps.delete(n); }
      for (let d = 0; d <= HALF_WINDOW; d++) {
        for (const n of d ? [c - d, c + d] : [c]) {
          const blob = blobs.get(n);
          if (!blob || bitmaps.has(n) || decoding.has(n) || decoding.size >= 3 || bitmaps.size + decoding.size >= MAX_DECODED) continue;
          decoding.add(n);
          createImageBitmap(blob)
            .then((bmp) => {
              if (!alive || Math.abs(n - Math.round(centre)) > HALF_WINDOW) { bmp.close(); return; }
              bitmaps.set(n, bmp);
              peak = Math.max(peak, bitmaps.size);
              stage.dataset.decodedPeak = String(peak);
            })
            .catch(() => { blobs.delete(n); })
            .finally(() => { decoding.delete(n); if (alive) { pump(); schedule(); } });
        }
      }
    };

    const onResize = () => { measured = false; last = Number.NaN; schedule(); };
    const ro = new ResizeObserver(onResize);
    ro.observe(pin);
    ro.observe(log);
    /* The words grow or shrink when the webfont arrives, and the lift depends on their height. */
    ro.observe(hero.firstElementChild!);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    apply();

    fetch(`/studio/${kind}/path.json`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((json: StudioPath) => {
        if (!alive) return;
        path = json;
        for (let n = 0; n < json.frames.length; n++) queue.push(n);
        onResize();
        load();
      })
      .catch(() => { stage.dataset.failed = "true"; });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      for (const bmp of bitmaps.values()) bmp.close();
      bitmaps.clear();
    };
  }, [enhanced, kind, shape]);

  return { stageRef, pinRef, canvasRef, heroRef };
}

function Words() {
  return (
    <div className="st-words">
      <h1><span>{FIRST}</span> <span>{LAST}</span></h1>
      <p>{IDENTITY.intro}</p>
      <CtaRow />
    </div>
  );
}

export default function StudioHero() {
  const [mode, setMode] = useState<Mode>(readMode);
  const { stageRef, pinRef, canvasRef, heroRef } = useStudio(mode);
  const { enhanced, kind, shape } = mode;
  const at = anchorsSvh(KEYS[kind]);

  useEffect(() => {
    const queries = [PHONE_QUERY, SHORT_QUERY, "(prefers-reduced-motion: reduce)"].map((q) => window.matchMedia(q));
    const update = () => setMode((was) => {
      const now = readMode();
      return now.enhanced === was.enhanced && now.kind === was.kind && now.shape === was.shape ? was : now;
    });
    for (const q of queries) q.addEventListener("change", update);
    return () => { for (const q of queries) q.removeEventListener("change", update); };
  }, []);

  const termSize: CSSProperties = { width: TERM_BOX[kind].w, height: TERM_BOX[kind].h };
  const sheetSize: CSSProperties = { width: SHEET_BOX[shape].w, height: SHEET_BOX[shape].h };

  return (
    <div className="st-root" data-kind={kind} data-shape={shape}>
      <SkipLink targetId="studio-main" />
      <header className="st-bar">
        <nav className="st-links" aria-label="Sections">
          <a href="#studio-work">Work</a>
          <a href="#studio-decision">Decision</a>
          <a href="#studio-career">Career</a>
          <a href="#studio-contact">Contact</a>
        </nav>
        <div className="st-bar__end">
          <a className="sc-askjump" href="#studio-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("studio-main")}>
        {enhanced ? (
          <section className="st-stage" ref={stageRef} style={{ height: `${TRAVEL_SVH + 100}svh` }} aria-label="The studio">
            <div className="st-hero" ref={heroRef}><Words /></div>
            <p className="visually-hidden">{ALT.open}</p>
            <div className="st-pin" ref={pinRef} aria-hidden="true">
              <div className="st-poster" data-poster=""><Still stop="open" alt="" eager /></div>
              <canvas ref={canvasRef} className="st-canvas" />
              <div className="st-shade" />
              <div className="st-term" data-term="" style={termSize}>
                <Transcript live />
                <div className="st-term__log"><Log /></div>
              </div>
              <div className="st-dim" data-dim="" />
              {PROJECTS.slice(0, SHEET_COUNT).map((p, i) => (
                <div key={p.id} className="st-sheet" data-sheet={i} style={sheetSize}>
                  <WallFace project={p} shape={shape} />
                  <SheetBody project={p} index={i} />
                </div>
              ))}
            </div>
            <SpokenSection id="studio-terminal" top={at.terminal} title="On the terminal">
              {TRANSCRIPT.filter((l) => l.tone !== "gap" && l.tone !== "cmd").map((l) => <p key={l.text}>{l.text}</p>)}
            </SpokenSection>
            <SpokenSection id="studio-work" top={at.work} title="Work"><SpokenProjects /></SpokenSection>
            <SpokenSection id="studio-decision" top={at.decision} title="One decision"><SpokenDecision /></SpokenSection>
            <SpokenSection id="studio-career" top={at.career} title="Career"><SpokenCareer /></SpokenSection>
          </section>
        ) : (
          <>
            <section className="st-flat st-flat--open" aria-label="The studio">
              <Still stop="open" alt={ALT.open} eager />
              <Words />
            </section>
            <section className="st-flat st-flat--term" aria-label="On the terminal"><div className="st-screen"><Transcript live={false} /></div></section>
            <section id="studio-work" className="st-flat" aria-labelledby="studio-work-h">
              <h2 id="studio-work-h">Work</h2>
              <Still stop="sheets" alt={ALT.sheets} />
              <div className="st-wall">
                {PROJECTS.slice(0, SHEET_COUNT).map((p, i) => <article key={p.id} className="st-page"><SheetBody project={p} index={i} /></article>)}
              </div>
            </section>
            <section id="studio-decision" className="st-flat st-flat--term" aria-labelledby="studio-decision-h">
              <h2 id="studio-decision-h">One decision, and the career behind it</h2>
              <div id="studio-career" className="st-screen"><Log /></div>
            </section>
            <section className="st-flat" aria-label="The desk"><Still stop="close" alt={ALT.close} /></section>
          </>
        )}

        <section id="studio-contact" className="st-contact" aria-labelledby="studio-contact-h">
          <div className="st-contact__in">
            <div className="st-contact__main">
              <h2 id="studio-contact-h">Contact</h2>
              <p className="st-contact__email"><a href={EMAIL_HREF}>{EMAIL}</a></p>
              <CtaRow />
              <CopyEmail />
              <p className="st-contact__open">{AVAILABILITY}</p>
            </div>
            <div className="st-contact__side">
              <ul>
                {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                  <li key={c.k}><ContactLabel k={c.k} /><a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.v}</a></li>
                ))}
              </ul>
              <AskAI id="studio-ask" />
            </div>
          </div>
          <p className="st-colophon">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
