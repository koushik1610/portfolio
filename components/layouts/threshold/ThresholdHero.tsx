"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import "./styles.css";
import { IDENTITY, EMAIL, EMAIL_HREF, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import type { Project } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { HERO_AT, LANDS, REST, ROOM, SPOTS, TRAVEL_SVH, clamp, clarity, doorway, framesAt, lensOf, moveOf, svhAt, swayAt, walkAt, worldAt } from "./walk";
import type { Kind, Lens, Path } from "./walk";
import { makeScene } from "./scene";
import type { Scene } from "./scene";

/* Threshold: a red door stands alone on still water. The scroll walks through
   it into another land, where the next door is already open. The work stands
   beside the path and passes the visitor. The last door leads back to the
   water. Every position comes from the scroll offset (walk.ts). */

const DECISION = decisionById("exceptions");
const [FIRST, LAST] = IDENTITY.name.split(" ");

/* ── What stands beside the path ─────────────────────────────────────────── */
function Work({ project }: { project: Project }) {
  return (
    <>
      {project.stat ? <p className="tl-fig"><strong>{project.stat.value}</strong> <span>{project.statLabel ?? project.stat.label}</span></p> : null}
      <h3>{project.name}</h3>
      <p>{project.prose.medium}</p>
      <p className="tl-meta">{STATUS_LABEL[project.status]}. {project.stack.join(", ")}</p>
    </>
  );
}

function Decision() {
  return (
    <>
      <h3>{DECISION.title}</h3>
      <p className="tl-label">I chose</p>
      <p>{DECISION.decided}</p>
      <p className="tl-label">I turned down</p>
      <p>{DECISION.rejected}</p>
      <p className="tl-label">The cost</p>
      <p>{DECISION.cost}</p>
    </>
  );
}

function Career() {
  return (
    <ol className="tl-roles">
      {CAREER.map((r) => (
        <li key={r.id}>
          <h3>{r.title}</h3>
          <p>{r.org}, {period(r.period)}</p>
        </li>
      ))}
    </ol>
  );
}

const STANDING: ReadonlyArray<{ key: string; body: ReactNode }> = [
  ...PROJECTS.slice(0, SPOTS.length - 2).map((p) => ({ key: p.id, body: <Work project={p} /> })),
  { key: "decision", body: <Decision /> },
  { key: "career", body: <Career /> },
];

/* ── How this visitor gets the page ──────────────────────────────────────── */
interface Mode { walking: boolean; kind: Kind; turn: number }
const PHONE_QUERY = "(max-aspect-ratio: 23/20)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function readMode(turn = 0): Mode {
  if (typeof window === "undefined") return { walking: false, kind: "wide", turn };
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return {
    walking: !window.matchMedia(REDUCE_QUERY).matches && !nav.connection?.saveData && typeof WebGL2RenderingContext !== "undefined",
    kind: window.matchMedia(PHONE_QUERY).matches ? "phone" : "wide",
    turn,
  };
}

const frameFile = (kind: Kind, n: number) => `/threshold/${kind}/${String(n).padStart(3, "0")}.webp`;

/* One frame of each land, for the version that does not move. */
const STILLS = [0, 31, 65, 99, 133] as const;
const ALT = [
  "A red door stands open on still water at dusk. Through it there is a desert.",
  "The same red door stands in sand dunes under a blue sky.",
  "The red door stands in a snowfield, with firs in the mist behind it.",
  "The red door stands in tall grass at sunset.",
  "The red door stands on dark water under the stars.",
] as const;

function Still({ n, alt, eager }: { n: number; alt: string; eager?: boolean }) {
  return (
    <picture className="tl-still">
      <source media={PHONE_QUERY} srcSet={frameFile("phone", n)} width={1170} height={2532} />
      <img src={frameFile("wide", n)} width={1920} height={1200} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
    </picture>
  );
}

/* Compressed frames stay in memory. Only the ones around the camera are kept as pictures. */
const WINDOW = 3;
const AHEAD = 30;

function useWalk(mode: Mode, restart: () => void, giveUp: () => void) {
  const stageRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const { walking, kind, turn } = mode;

  useEffect(() => {
    const stage = stageRef.current, pin = pinRef.current, canvas = canvasRef.current, hero = heroRef.current;
    if (!walking || !stage || !pin || !canvas || !hero) return;
    const standing = [...pin.querySelectorAll<HTMLElement>("[data-spot]")];
    const things = [{ el: hero, at: HERO_AT }, ...standing.map((el, i) => ({ el, at: SPOTS[i].at }))];

    let alive = true, raf = 0, measured = false, centre = 0, last = Number.NaN, drawn = "";
    let path: Path | null = null, scene: Scene | null = null, lens: Lens | null = null;
    let vw = 1, vh = 1, density = 1, travel = 1;
    let rests: Array<{ x: number; y: number }> = [];
    const blobs = new Map<number, Blob>();
    const decoding = new Set<number>();
    const retried = new Set<number>();
    const queue: number[] = [];
    let fetching = 0;

    const measure = () => {
      if (!path) return;
      measured = true;
      vw = pin.clientWidth;
      vh = pin.clientHeight;
      travel = Math.max(1, stage.offsetHeight - vh);
      lens = lensOf(vw, vh, path);
      /* No sharper than the frames themselves: more costs memory and shows nothing. */
      density = Math.min(window.devicePixelRatio || 1, Math.max(1, 1 / lens.scale));
      const w = Math.round(vw * density), h = Math.round(vh * density);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      rests = things.map(({ el }) => ({ x: el.offsetLeft, y: el.offsetTop }));
      things.forEach(({ el }, i) => { el.style.transformOrigin = `${-rests[i].x}px ${-rests[i].y}px`; });
      drawn = "";
      last = Number.NaN;
    };

    const draw = (s: number) => {
      if (!scene || !path || !lens) return;
      const { a, b, t } = framesAt(path.s, s);
      /* Stay on the nearer frame, and change over in the middle of the gap. */
      let mix = clamp((t - 0.4) / 0.2);
      let A = a, B = b;
      if (!scene.has(a) && !scene.has(b)) {
        let near = -1;
        for (let n = 0; n < path.s.length; n++) if (scene.has(n) && (near < 0 || Math.abs(n - a) < Math.abs(near - a))) near = n;
        if (near < 0) return;
        A = B = near;
        mix = 0;
      }
      const picture = `${s.toFixed(4)} ${scene.has(A)} ${scene.has(B)} ${A} ${B}`;
      if (picture === drawn) return;
      drawn = picture;
      scene.draw({ vw, vh, density, lens, s, x: swayAt(kind, s) }, A, B, mix);
      stage.dataset.ready = "true";
    };

    const apply = () => {
      raf = 0;
      if (!alive || !path) return;
      if (!measured) measure();
      const s = walkAt(clamp(-stage.getBoundingClientRect().top / travel));
      centre = framesAt(path.s, s).a;
      pump();
      load();
      draw(s);
      if (s === last) return;
      last = s;
      stage.dataset.walked = s.toFixed(3);

      const here = worldAt(s);
      for (let i = 0; i < things.length; i++) {
        const { el, at } = things[i];
        const move = moveOf(kind, at, s, lens!);
        const show = at > s ? (i ? clarity(kind, move.d) : clamp((move.d - 2.1) / 1.4)) : 0;
        el.style.visibility = show > 0 ? "visible" : "hidden";
        if (show <= 0) continue;
        el.style.opacity = show.toFixed(3);
        el.style.transform = `translate(${move.x.toFixed(2)}px, ${move.y.toFixed(2)}px) scale(${move.k.toFixed(5)})`;
        /* Words in the next land show through the open door only. */
        if (worldAt(at) > here) {
          const [l, t, r, b] = doorway(kind, (here + 1) * ROOM, s, lens!);
          const X = (v: number) => (v - move.x) / move.k - rests[i].x, Y = (v: number) => (v - move.y) / move.k - rests[i].y;
          el.style.clipPath = `polygon(${X(l).toFixed(1)}px ${Y(t).toFixed(1)}px, ${X(r).toFixed(1)}px ${Y(t).toFixed(1)}px, ${X(r).toFixed(1)}px ${Y(b).toFixed(1)}px, ${X(l).toFixed(1)}px ${Y(b).toFixed(1)}px)`;
        } else el.style.clipPath = "none";
      }
    };
    const schedule = () => { if (alive && !raf) raf = requestAnimationFrame(apply); };

    /* Nearest first. Every eighth frame comes early, so a jump in the page has a
       picture to start from. Far frames wait until they are near. */
    const turnOf = (n: number) => { const d = Math.abs(n - centre); return n % 8 === 0 ? Math.min(d, 16) : d; };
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
          .catch(() => { if (!retried.has(n)) { retried.add(n); queue.push(n); } })
          .finally(() => { fetching--; if (alive) { pump(); load(); } });
      }
    };

    const near = (n: number) => n >= centre - WINDOW && n <= centre + 1 + WINDOW;
    const pump = () => {
      if (!scene) return;
      const live = scene;
      live.keep((n) => near(n) || (!live.has(centre) && !live.has(centre + 1) && Math.abs(n - centre) < 12));
      for (let d = 0; d <= WINDOW; d++) {
        for (const n of d ? [centre + 1 + d, centre - d] : [centre, centre + 1]) {
          const blob = blobs.get(n);
          if (!blob || live.has(n) || decoding.has(n) || decoding.size >= 2) continue;
          decoding.add(n);
          createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" })
            .then((picture) => {
              if (alive && near(n) && !live.has(n)) live.put(n, picture);
              picture.close();
              stage.dataset.pictures = String(Math.max(Number(stage.dataset.pictures ?? 0), live.count()));
            })
            .catch(() => { blobs.delete(n); })
            .finally(() => { decoding.delete(n); if (alive) { pump(); schedule(); } });
        }
      }
    };

    const onResize = () => { measured = false; schedule(); };
    const onLost = (e: Event) => { e.preventDefault(); delete stage.dataset.ready; };
    const ro = new ResizeObserver(onResize);
    ro.observe(pin);
    for (const { el } of things) ro.observe(el);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", restart);

    fetch(`/threshold/${kind}/path.json`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((json: Path) => {
        if (!alive) return;
        scene = makeScene(canvas, json);
        if (!scene) { giveUp(); return; }
        path = json;
        for (let n = 0; n < json.s.length; n++) queue.push(n);
        onResize();
      })
      .catch(() => { if (alive) giveUp(); });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", restart);
      scene?.end();
      for (const { el } of things) el.removeAttribute("style");
    };
  }, [walking, kind, turn, restart, giveUp]);

  return { stageRef, pinRef, canvasRef, heroRef };
}

function Words() {
  return (
    <>
      <h1><span>{FIRST}</span> <span>{LAST}</span></h1>
      <p>{IDENTITY.lede} {IDENTITY.method}</p>
      <CtaRow />
    </>
  );
}

/* The same words once more in reading order. The pinned picture is hidden from
   a screen reader, so each sentence is announced once. */
function Spoken({ id, s, title, children }: { id: string; s: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="tl-anchor" style={{ top: `${svhAt(s).toFixed(1)}svh` }} aria-labelledby={`${id}-h`}>
      <div className="visually-hidden"><h2 id={`${id}-h`}>{title}</h2>{children}</div>
    </section>
  );
}

const readAt = (i: number) => SPOTS[i].at - REST;

export default function ThresholdHero() {
  const [mode, setMode] = useState<Mode>(readMode);
  const [{ restart, giveUp }] = useState(() => ({
    restart: () => setMode((was) => readMode(was.turn + 1)),
    giveUp: () => setMode((was) => ({ ...was, walking: false })),
  }));
  const { stageRef, pinRef, canvasRef, heroRef } = useWalk(mode, restart, giveUp);
  const { walking, kind, turn } = mode;

  useEffect(() => {
    const queries = [PHONE_QUERY, REDUCE_QUERY].map((q) => window.matchMedia(q));
    const update = () => setMode((was) => readMode(was.turn));
    for (const q of queries) q.addEventListener("change", update);
    return () => { for (const q of queries) q.removeEventListener("change", update); };
  }, []);

  return (
    <div className="tl-root" data-kind={kind}>
      <SkipLink targetId="threshold-main" />
      <header className="tl-bar">
        <nav className="tl-links" aria-label="Sections">
          <a href="#threshold-work">Work</a>
          <a href="#threshold-decision">Decision</a>
          <a href="#threshold-career">Career</a>
          <a href="#threshold-contact">Contact</a>
        </nav>
        <div className="tl-bar__end">
          <a className="sc-askjump" href="#threshold-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("threshold-main")}>
        {walking ? (
          <section className="tl-stage" ref={stageRef} style={{ height: `${TRAVEL_SVH + 100}svh` }} aria-label="The walk">
            <div className="tl-pin" ref={pinRef}>
              <div className="tl-picture" aria-hidden="true">
                <Still n={0} alt="" eager />
                <canvas key={`${kind}${turn}`} ref={canvasRef} className="tl-canvas" />
              </div>
              <div className="tl-hero" ref={heroRef} data-land="water"><Words /></div>
              <div className="tl-standing" aria-hidden="true">
                {STANDING.map(({ key, body }, i) => (
                  <div key={key} className={`tl-spot is-${SPOTS[i].side}`} data-spot={key} data-land={LANDS[worldAt(SPOTS[i].at)]}>{body}</div>
                ))}
              </div>
            </div>
            <p className="visually-hidden">{ALT[0]}</p>
            <Spoken id="threshold-work" s={readAt(0)} title="Work">{PROJECTS.slice(0, SPOTS.length - 2).map((p) => <div key={p.id}><Work project={p} /></div>)}</Spoken>
            <Spoken id="threshold-decision" s={readAt(SPOTS.length - 2)} title="One decision"><Decision /></Spoken>
            <Spoken id="threshold-career" s={readAt(SPOTS.length - 1)} title="Career"><Career /></Spoken>
          </section>
        ) : (
          <>
            <section className="tl-flat" data-land="water" aria-label="The door"><Still n={STILLS[0]} alt={ALT[0]} eager /><div className="tl-flat__words tl-hero"><Words /></div></section>
            <section id="threshold-work" aria-labelledby="threshold-work-h">
              <h2 id="threshold-work-h" className="visually-hidden">Work</h2>
              {[1, 2, 3].map((k) => (
                <div key={k} className="tl-flat" data-land={LANDS[k]}>
                  <Still n={STILLS[k]} alt={ALT[k]} />
                  <div className="tl-flat__words">{PROJECTS.slice(k * 2 - 2, k * 2).map((p) => <article key={p.id}><Work project={p} /></article>)}</div>
                </div>
              ))}
            </section>
            <div className="tl-flat" data-land="night">
              <Still n={STILLS[4]} alt={ALT[4]} />
              <div className="tl-flat__words">
                <section id="threshold-decision" aria-labelledby="threshold-decision-h"><h2 id="threshold-decision-h">One decision</h2><Decision /></section>
                <section id="threshold-career" aria-labelledby="threshold-career-h"><h2 id="threshold-career-h">Career</h2><Career /></section>
              </div>
            </div>
          </>
        )}

        <section id="threshold-contact" className="tl-contact" aria-labelledby="threshold-contact-h">
          <div className="tl-contact__in">
            <div>
              <h2 id="threshold-contact-h">Contact</h2>
              <p className="tl-contact__email"><a href={EMAIL_HREF}>{EMAIL}</a></p>
              <CtaRow />
              <CopyEmail />
              <p className="tl-contact__open">{AVAILABILITY}</p>
            </div>
            <div className="tl-contact__side">
              <ul>
                {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                  <li key={c.k}><ContactLabel k={c.k} /><a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.v}</a></li>
                ))}
              </ul>
              <AskAI id="threshold-ask" />
            </div>
          </div>
          <p className="tl-colophon">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
