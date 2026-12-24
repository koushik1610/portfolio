import "./styles.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import {
  IDENTITY,
  PORTRAITS,
  PROJECTS,
  PROJECT_WHY,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  decisionById,
  projectById,
} from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { BigName } from "@/components/layouts/_shared/BigName";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { clampTilt, shouldFlick, wrapIndex } from "./deck";

/* Card: printed specimen cards on a warm-neutral archival surface.
   Front card is the owner portrait, condensed name, and one-line lede;
   project cards sit fanned behind it. */

const DECISION = decisionById("d-12");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST] = IDENTITY.name.split(" ");
const CASES = PROJECTS.map((p) => ({ ...p, why: PROJECT_WHY[p.id] }));

type DeckItem =
  | { kind: "owner"; id: "owner" }
  | { kind: "project"; id: string; project: (typeof CASES)[number] };

const DECK_ITEMS: ReadonlyArray<DeckItem> = [
  { kind: "owner", id: "owner" },
  ...CASES.map((project) => ({ kind: "project" as const, id: project.id, project })),
];

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  vx: number;
  locked: "x" | "y" | null;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function CardHero() {
  const [topIndex, setTopIndex] = useState(0);
  const [dragDx, setDragDx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [throwing, setThrowing] = useState<{ index: number; dir: 1 | -1 } | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const throwTimerRef = useRef<number>(0);
  const reducedMotion = useReducedMotion();
  const total = DECK_ITEMS.length;

  useEffect(() => () => window.clearTimeout(throwTimerRef.current), []);

  const flick = useCallback(
    (delta: 1 | -1, dirOverride?: 1 | -1) => {
      window.clearTimeout(throwTimerRef.current);
      setIsDragging(false);
      setDragDx(0);
      dragRef.current = null;

      if (reducedMotion) {
        setThrowing(null);
        setTopIndex((i) => wrapIndex(i + delta, total));
        return;
      }

      const outgoing = topIndex;
      const dir: 1 | -1 = dirOverride ?? (delta > 0 ? -1 : 1);
      setThrowing({ index: outgoing, dir });
      setTopIndex((i) => wrapIndex(i + delta, total));
      throwTimerRef.current = window.setTimeout(() => {
        setThrowing((cur) => (cur?.index === outgoing ? null : cur));
      }, 340);
    },
    [reducedMotion, topIndex, total]
  );

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as HTMLElement).closest("a, button")) return;
    window.clearTimeout(throwTimerRef.current);
    setThrowing(null);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
      locked: null,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (!d.locked) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        d.locked = "y";
        return;
      }
      d.locked = "x";
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!reducedMotion) setIsDragging(true);
    }

    if (d.locked !== "x") return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastTime);
    d.vx = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastTime = now;
    if (!reducedMotion) setDragDx(dx);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const wasHorizontal = d.locked === "x";
    const vx = d.vx;
    dragRef.current = null;
    setIsDragging(false);
    setDragDx(0);

    if (!wasHorizontal) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (shouldFlick(dx, vx)) {
      const dir: 1 | -1 = dx < 0 || vx < 0 ? -1 : 1;
      flick(1, dir);
    }
  };

  const onDeckKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      flick(1, -1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      flick(-1, 1);
    }
  };

  const dragProgress = Math.min(1, Math.abs(dragDx) / 160);

  return (
    <div className="cd-root">
      <SkipLink targetId="card-main" />
      <header className="cd-bar">
        <a className="cd-mark" href="#card-main">
          {FIRST}
          <span className="visually-hidden"> Kotamraju, home</span>
        </a>
        <nav className="cd-links" aria-label="Sections">
          <a href="#cd-work">Work</a>
          <a href="#cd-decision">Decision</a>
          <a href="#cd-career">Career</a>
          <a href="#cd-contact">Contact</a>
        </nav>
        <div className="cd-bar__end">
          <a className="sc-askjump" href="#cd-ask">
            Ask an AI
          </a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("card-main")}>
        <section className="cd-hero" aria-labelledby="cd-name">
          <div className="cd-deck-wrap" onKeyDown={onDeckKeyDown}>
            <div
              className="cd-deck"
              role="region"
              aria-roledescription="card deck"
              aria-label="Profile and project cards. Use left and right arrow keys to cycle."
              tabIndex={0}
              data-dragging={isDragging ? "true" : undefined}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              {DECK_ITEMS.map((item, idx) => {
                const offset = (idx - topIndex + total) % total;
                const isThrowing = throwing?.index === idx;
                const depth = isThrowing ? "throwing" : offset <= 3 ? String(offset) : "back";
                const isFront = offset === 0;

                let inlineStyle: CSSProperties | undefined;
                if (isFront && isDragging && !reducedMotion) {
                  const tilt = clampTilt(dragDx);
                  const lift = -Math.min(18, Math.abs(dragDx) * 0.08);
                  inlineStyle = {
                    transform: `translate3d(${dragDx}px, ${lift}px, 24px) rotate(${-1.5 + tilt}deg)`,
                  };
                } else if (offset === 1 && isDragging && !reducedMotion) {
                  const mix = 1 - dragProgress;
                  inlineStyle = {
                    transform: `rotate(${3.2 * mix - 1.5 * dragProgress}deg) translate3d(${18 * mix}px, ${8 * mix}px, ${-24 * mix}px)`,
                  };
                } else if (isThrowing && throwing) {
                  inlineStyle = {
                    "--cd-throw-dir": throwing.dir,
                  } as CSSProperties;
                }

                if (item.kind === "owner") {
                  return (
                    <article
                      key={item.id}
                      className="cd-card"
                      data-depth={depth}
                      data-throw={isThrowing ? (throwing.dir < 0 ? "left" : "right") : undefined}
                      aria-hidden={!isFront}
                      style={inlineStyle}
                    >
                      <div className="cd-card__head">
                        <span className="cd-card__mark">CARD 01/{String(total).padStart(2, "0")}</span>
                        <span>{IDENTITY.employer}</span>
                      </div>
                      <div className="cd-card__media">
                        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                        <img
                          src={PORTRAITS.photo.src}
                          width={PORTRAITS.photo.width}
                          height={PORTRAITS.photo.height}
                          alt={PORTRAITS.photo.alt}
                          fetchPriority="high"
                          decoding="async"
                          draggable={false}
                        />
                      </div>
                      <div className="cd-card__foot">
                        <h1 id="cd-name" className="cd-name">
                          {IDENTITY.name}
                        </h1>
                        <p className="cd-card__lede">{IDENTITY.lede}</p>
                      </div>
                    </article>
                  );
                }

                const p = item.project;
                return (
                  <article
                    key={item.id}
                    className="cd-card"
                    data-depth={depth}
                    data-throw={isThrowing ? (throwing.dir < 0 ? "left" : "right") : undefined}
                    aria-hidden={!isFront}
                    style={inlineStyle}
                  >
                    <div className="cd-card__head">
                      <span className="cd-card__mark">
                        CARD {String(idx + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
                      </span>
                      <span>{STATUS_LABEL[p.status]}</span>
                    </div>
                    <div className="cd-card__media">
                      {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                      <img
                        src={`/work/${p.id}.webp`}
                        width={960}
                        height={600}
                        alt={p.shortName ?? p.name}
                        decoding="async"
                        draggable={false}
                      />
                    </div>
                    <div className="cd-card__foot">
                      <p className="cd-card__title">{p.name}</p>
                      <p className="cd-card__lede">{p.prose.short}</p>
                      <a
                        className="cd-card__link"
                        href={`#cd-work-${p.id}`}
                        tabIndex={isFront ? 0 : -1}
                      >
                        Read case
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="cd-deck__controls">
              <button
                type="button"
                className="cd-deck__btn"
                onClick={() => flick(-1, 1)}
                aria-label="Previous card"
              >
                Prev
              </button>
              <span className="cd-deck__count cd-num" aria-live="polite">
                {topIndex + 1} / {total}
              </span>
              <button
                type="button"
                className="cd-deck__btn"
                onClick={() => flick(1, -1)}
                aria-label="Next card"
              >
                Next
              </button>
            </div>
          </div>

          <div className="cd-hero__side">
            <p className="cd-hero__statement">{IDENTITY.method}</p>
            <p className="cd-hero__proof">
              <span className="cd-num">{FIGURES[1].value}</span> {FIGURES[1].label} across{" "}
              <span className="cd-num">{FIGURES[0].value}</span> {FIGURES[0].label}.
            </p>
            <CtaRow />
          </div>
        </section>

        <section className="cd-own" aria-labelledby="cd-own-h">
          <div className="cd-own__card">
            <h2 id="cd-own-h">{BASELINE.name}</h2>
            <p className="cd-own__copy">{BASELINE.prose.medium}</p>
            <dl className="cd-figures">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt>
                    <span className="cd-figures__n">{s.value}</span> {s.label}
                  </dt>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="cd-work" className="cd-work" aria-labelledby="cd-work-h">
          <div className="cd-work__head">
            <h2 id="cd-work-h">Work index</h2>
            <p>Seven systems from the deck, in order.</p>
          </div>
          <ol className="cd-index">
            {CASES.map((c) => (
              <li key={c.id} id={`cd-work-${c.id}`} className="cd-index__card">
                <div className="cd-index__meta">
                  <span className="cd-index__status">{STATUS_LABEL[c.status]}</span>
                  {c.stat ? (
                    <span className="cd-num">
                      {c.stat.value} {c.statLabel ?? c.stat.label}
                    </span>
                  ) : null}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img
                  className="cd-index__img"
                  src={`/work/${c.id}.webp`}
                  width={960}
                  height={600}
                  alt={c.shortName ?? c.name}
                  loading="lazy"
                  decoding="async"
                />
                <div className="cd-index__body">
                  <h3>{c.name}</h3>
                  <p className="cd-index__why">
                    <strong>{c.why.wrong}</strong> {c.why.mattered}
                  </p>
                  <p className="cd-index__text">{c.prose.medium}</p>
                </div>
                {c.caveat ? <p className="cd-index__foot">{c.caveat}</p> : <div />}
              </li>
            ))}
          </ol>
        </section>

        <section id="cd-decision" className="cd-decision" aria-labelledby="cd-decision-h">
          <div className="cd-decision__lead">
            <h2 id="cd-decision-h">{DECISION.title}</h2>
            {DECISION.quote ? <p className="cd-quote">&ldquo;{DECISION.quote.text}&rdquo;</p> : null}
          </div>
          <div>
            <dl className="cd-record">
              <div>
                <dt>The problem</dt>
                <dd>{DECISION.problem}</dd>
              </div>
              <div>
                <dt>I chose</dt>
                <dd>{DECISION.decided}</dd>
              </div>
              <div>
                <dt>I turned down</dt>
                <dd>{DECISION.rejected}</dd>
              </div>
            </dl>
            <details className="cd-more">
              <summary>Why the other way was tempting, and what this cost</summary>
              <dl className="cd-record">
                {DECISION.whyTempting ? (
                  <div>
                    <dt>Tempting</dt>
                    <dd>{DECISION.whyTempting}</dd>
                  </div>
                ) : null}
                {DECISION.cost ? (
                  <div>
                    <dt>Cost</dt>
                    <dd>{DECISION.cost}</dd>
                  </div>
                ) : null}
                {DECISION.limitation ? (
                  <div>
                    <dt>Limit</dt>
                    <dd>{DECISION.limitation}</dd>
                  </div>
                ) : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="cd-career" className="cd-career" aria-labelledby="cd-career-h">
          <h2 id="cd-career-h">Where I have worked</h2>
          <ol className="cd-roles">
            {CAREER.map((r) => (
              <li key={r.id}>
                <p className="cd-roles__when">{period(r.period)}</p>
                <h3>{r.title}</h3>
                <p className="cd-roles__org">{r.org}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="cd-contact" className="cd-contact" aria-labelledby="cd-contact-h">
          <div className="cd-contact__lead">
            <h2 id="cd-contact-h">Write to me</h2>
            <p>{AVAILABILITY}.</p>
            <CtaRow />
          </div>
          <div>
            <ul className="cd-contact__list">
              {CONTACT.map((c) => (
                <li key={c.k}>
                  <ContactLabel k={c.k} />
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {c.v}
                    {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                  </a>
                  {c.k === "Email" ? <CopyEmail /> : null}
                </li>
              ))}
            </ul>
            <AskAI id="cd-ask" />
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="cd-footer">
        <BigName name={FIRST} className="cd-big" />
        <div className="cd-footer__line">
          <p>{IDENTITY.name}</p>
          <p>{CONTENT_REVISION.label}</p>
        </div>
      </footer>
    </div>
  );
}
