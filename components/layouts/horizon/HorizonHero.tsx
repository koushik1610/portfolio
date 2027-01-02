import "./styles.css";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATUS_LABEL, period, periodParts } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { rimAngle } from "./route";
import { watchCover } from "@/components/layouts/_shared/scrollStage";

/* Horizon: the career sits on the rim of a planet, and daylight opens out of
   it in one circular reveal. Browsers with CSS scroll timelines animate the
   disc from `entry 0% cover 55%`; browsers without them get the same transform
   from the scroll position through watchCover, with the same start (12svh down,
   scale 0.45) and end. Nothing moves under reduced motion. */

const [FIRST, ...REST] = IDENTITY.name.split(" ");
const ROUTE = [...CAREER].reverse();
const SPAN = 48;

/* A point on the circle of the route box (viewBox 1000 square). */
const onRim = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(500 + r * Math.sin(a)).toFixed(1)} ${(500 - r * Math.cos(a)).toFixed(1)}`;
};
const ARCS = ROUTE.slice(1).map((role, i) => {
  const from = rimAngle(i, ROUTE.length, SPAN);
  const to = rimAngle(i + 1, ROUTE.length, SPAN);
  return { id: role.id, d: `M ${onRim(from, 500)} Q ${onRim((from + to) / 2, 534)} ${onRim(to, 500)}` };
});
const DECISION = decisionById("certificates");

export default function HorizonHero() {
  const dawn = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = dawn.current;
    const discEl = disc.current;
    if (!el || !discEl) return;
    /* Keep the CSS view timeline where it exists; the fallback is only for
       browsers that do not support animation-timeline: view(). */
    if (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: view()")) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let stop: (() => void) | undefined;
    const apply = (p: number) => {
      discEl.style.transform = p >= 1 ? "none" : `translateY(${(12 * (1 - p)).toFixed(4)}svh) scale(${(0.45 + 0.55 * p).toFixed(4)})`;
    };
    const start = () => {
      stop?.();
      stop = undefined;
      discEl.style.transform = "";
      if (!motion.matches) return;
      stop = watchCover(el, apply, 0, 0.55);
    };
    start();
    motion.addEventListener("change", start);
    return () => {
      motion.removeEventListener("change", start);
      stop?.();
      discEl.style.transform = "";
    };
  }, []);

  return (
    <div className="hz-root">
      <SkipLink targetId="horizon-main" />
      <header className="hz-bar">
        <a className="hz-mark" href="#horizon-main">
          {FIRST}
          <span className="visually-hidden"> {REST.join(" ")}, home</span>
        </a>
        <nav className="hz-links" aria-label="Sections">
          <a href="#hz-work">Work</a>
          <a href="#hz-career">Career</a>
          <a href="#hz-contact">Contact</a>
        </nav>
        <div className="hz-bar__end">
          <a className="sc-askjump" href="#hz-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("horizon-main")}>
        <section className="hz-sky" aria-labelledby="hz-name">
          <div className="hz-intro">
            <h1 id="hz-name" className="hz-name">
              {IDENTITY.name}
            </h1>
            <p className="hz-lede">{IDENTITY.lede}</p>
            <div className="hz-aside">
              <p className="hz-method">{IDENTITY.method}</p>
              <CtaRow />
            </div>
          </div>

          <div className="hz-world">
            <div className="hz-planet" aria-hidden="true">
              <span className="hz-meridian hz-meridian--1" />
              <span className="hz-meridian hz-meridian--2" />
              <span className="hz-meridian hz-meridian--3" />
            </div>
            <svg className="hz-arcs" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
              {ARCS.map((arc) => (
                <path key={arc.id} d={arc.d} />
              ))}
            </svg>
            <ol className="hz-route" aria-label="Career, oldest first">
              {ROUTE.map((role, i) => (
                <li
                  key={role.id}
                  className="hz-stop"
                  data-current={role.current ? "true" : undefined}
                  style={{ "--a": `${rimAngle(i, ROUTE.length, SPAN)}deg` } as CSSProperties}
                >
                  <span className="hz-stop__dot" aria-hidden="true" />
                  <span className="hz-stop__label">
                    <span className="hz-stop__year">{periodParts(role.period).from}</span>
                    <span className="hz-stop__org">{role.org}</span>
                    <span className="hz-stop__title">{role.title}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="hz-day">
          <div className="hz-dawn" ref={dawn}>
            <span className="hz-dawn__disc" aria-hidden="true" ref={disc} />
            <h2 className="hz-hook">Work</h2>
          </div>

          <section id="hz-work" className="hz-section" aria-label="Work">
            <ul className="hz-ledger">
              {PROJECTS.map((p) => (
                <li key={p.id} className="hz-row">
                  <p className="hz-row__figure">
                    {p.stat ? (
                      <>
                        <span className="hz-row__value">{p.stat.value}</span>
                        <span className="hz-row__label">{p.statLabel ?? p.stat.label}</span>
                      </>
                    ) : null}
                  </p>
                  <div className="hz-row__body">
                    <h3>{p.name}</h3>
                    <p>{p.prose.medium}</p>
                    <p className="hz-row__meta">
                      {STATUS_LABEL[p.status]}. {p.stack.join(", ")}.
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="hz-section" aria-labelledby="hz-decision-h">
            <h2 id="hz-decision-h">{DECISION.title}</h2>
            <dl className="hz-record">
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
              <div>
                <dt>The cost</dt>
                <dd>{DECISION.cost}</dd>
              </div>
            </dl>
          </section>

          <section id="hz-career" className="hz-section" aria-labelledby="hz-career-h">
            <h2 id="hz-career-h">Career</h2>
            <ol className="hz-roles">
              {CAREER.map((role) => (
                <li key={role.id} className="hz-role">
                  <p className="hz-role__period">{period(role.period)}</p>
                  <div>
                    <h3>{role.title}</h3>
                    <p className="hz-role__org">{role.org}</p>
                    <p>{role.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="hz-contact" className="hz-section hz-contact" aria-labelledby="hz-contact-h">
            <h2 id="hz-contact-h">{AVAILABILITY}</h2>
            <CtaRow />
            <ul className="hz-contacts">
              {CONTACT.map((c) => (
                <li key={c.k}>
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    <ContactLabel k={c.k} />
                    <span>{c.v}</span>
                    {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                  </a>
                </li>
              ))}
            </ul>
            <CopyEmail />
            <AskAI id="hz-ask" />
            <p className="hz-colophon">
              {IDENTITY.name}. {CONTENT_REVISION.label}
            </p>
          </section>
        </div>
        <SrSummary />
      </main>
    </div>
  );
}
