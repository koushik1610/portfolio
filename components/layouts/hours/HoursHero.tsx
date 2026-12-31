import "./styles.css";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { IDENTITY, EMAIL_HREF, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { watchStage } from "@/components/layouts/_shared/scrollStage";
import { SCENE_LABEL, sceneAt, type Scene } from "./scene";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { BigName } from "@/components/layouts/_shared/BigName";
import { HoursSky } from "./HoursSky";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Hours: the three ink drawings (desk, standing, falling) are one sheet that
   changes with the scroll position and with nothing else. The stage is 340svh
   tall with a sticky 100svh child; the scroll progress across the stage moves
   the sheet from desk to standing to falling and turns the ground from day to
   evening to night. After the stage the page stays at night to the end. The
   text at the left stays still while the drawings change at the right. Under
   reduced motion the three drawings rest one under another on the day ground,
   with no pinning. Reference, study only: brandonyasin.com. No code or assets
   taken. */

const PLATES: Record<Scene, { file: string; label: string; alt: string; height: number }> = {
  day: { file: "desk", label: SCENE_LABEL.day, alt: "Ink sketch of Koushik at a desk, typing on a laptop, a mug beside it", height: 657 },
  evening: { file: "standing", label: SCENE_LABEL.evening, alt: "Ink sketch of Koushik standing, one hand in a pocket, looking up", height: 647 },
  night: { file: "falling", label: SCENE_LABEL.night, alt: "Ink sketch of Koushik falling backwards through empty space, arms flung out", height: 657 },
};
const ORDER: Scene[] = ["day", "evening", "night"];
const PLATE_WIDTH = 1500;
const SCROLL_KEY = "hours-scroll";
const WIDTHS = [390, 780, 1280, 1500];
const srcSet = (file: string) => WIDTHS.map((w) => `/hours/${file}-${w}.webp ${w}w`).join(", ");
/* The 8:5 sheet crops the picture with object-fit: cover, so the picture is
   wider than its box. About 90vw on a wide screen, 170vw on a phone. */
const PLATE_SIZES = "(min-width: 1024px) 90vw, 170vw";

const DECISION = decisionById("d-11");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST] = IDENTITY.name.split(" ");
const CASES = PROJECTS.map((p) => ({ ...p, why: PROJECT_WHY[p.id] }));

function Proof({ where }: { where: "stage" | "below" }) {
  return (
    <p className={`hr-proof hr-proof--${where}`}>
      <span className="hr-num">{FIGURES[1].value}</span> {FIGURES[1].label} across <span className="hr-num">{FIGURES[0].value}</span> {FIGURES[0].label}. The <a href="/resume/">résumé</a> has the rest.
    </p>
  );
}

/** The work as one index. Opening a project turns the reading pane into its
 *  case study in place, with no page load (an accordion: heading, button,
 *  region). One case is always open. */
function Work() {
  const [open, setOpen] = useState(CASES[0].id);
  return (
    <section id="hr-work" className="hr-work" aria-labelledby="hr-work-h">
      <div className="hr-work__head">
        <h2 id="hr-work-h">Work</h2>
        <p>Open one to read it here.</p>
      </div>
      <div className="hr-cases" style={{ "--n": CASES.length } as CSSProperties}>
        {CASES.map((c) => {
          const on = c.id === open;
          return (
            <div key={c.id} className="hr-case" data-open={on ? "" : undefined}>
              <h3 className="hr-case__h">
                <button type="button" id={`hr-btn-${c.id}`} className="hr-case__btn" aria-expanded={on} aria-controls={`hr-case-${c.id}`} onClick={() => setOpen(c.id)}>
                  <span className="hr-case__name">{c.name}</span>
                  <span className="hr-case__status">{STATUS_LABEL[c.status]}</span>
                </button>
              </h3>
              <div id={`hr-case-${c.id}`} role="region" aria-labelledby={`hr-btn-${c.id}`} className="hr-case__body" hidden={!on}>
                <p className="hr-case__why"><strong>{c.why.wrong}</strong> {c.why.mattered}</p>
                <p className="hr-case__text">{c.prose.medium}</p>
                <dl className="hr-facts">
                  <div><dt>Status</dt><dd>{STATUS_LABEL[c.status]}</dd></div>
                  {c.stat ? <div><dt>Figure</dt><dd><span className="hr-num">{c.stat.value}</span> {c.statLabel ?? c.stat.label}</dd></div> : null}
                  {c.caveat ? <div><dt>Caveat</dt><dd>{c.caveat}</dd></div> : null}
                </dl>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function HoursHero() {
  const stageRef = useRef<HTMLElement>(null);
  const captionRef = useRef<HTMLSpanElement>(null);
  /* All three drawings mount at once under reduced motion, where they stack
     in the page and the other two would otherwise shift it a frame later. */
  const [loaded, setLoaded] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Desk loads with the first paint and high priority. Standing and falling
     start right after that first paint, so a wipe never lands on empty paper. */
  useEffect(() => {
    if (loaded) return;
    const id = window.requestAnimationFrame(() => setLoaded(true));
    return () => window.cancelAnimationFrame(id);
  }, [loaded]);

  /* The static export starts at one screen tall, so the browser's own scroll
     restoration on reload or Back clamps to the top. Remember where the stage
     was and put it back before the first theme paint. */
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)));
      } catch {
        /* Storage blocked: the reload opens at the top, as before. */
      }
    };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const stage = stageRef.current;
    if (!stage) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* A fragment link or a restored reload lands on its scene before paint. */
    try {
      if (window.location.hash.length > 1) {
        const id = decodeURIComponent(window.location.hash.slice(1));
        document.getElementById(id)?.scrollIntoView({ block: "start" });
        sessionStorage.removeItem(SCROLL_KEY);
      } else {
        const saved = sessionStorage.getItem(SCROLL_KEY);
        sessionStorage.removeItem(SCROLL_KEY);
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (saved !== null && nav && (nav.type === "reload" || nav.type === "back_forward")) {
          window.scrollTo(0, Number(saved) || 0);
        }
      }
    } catch {
      /* Blocked storage or a malformed hash: the scene still follows scroll. */
    }

    const apply = (p: number) => {
      const next = sceneAt(p);
      stage.style.setProperty("--hr-stand", next.standingWipe.toFixed(4));
      stage.style.setProperty("--hr-fall", next.fallingWipe.toFixed(4));
      stage.style.setProperty("--hr-move", next.fallMove.toFixed(4));
      stage.style.setProperty("--hr-p", p.toFixed(4));
      if (root.dataset.daypart !== next.scene) root.dataset.daypart = next.scene;
      const caption = captionRef.current;
      const label = SCENE_LABEL[next.scene];
      if (caption && caption.textContent !== label) caption.textContent = label;
    };

    let stop: (() => void) | undefined;
    const start = () => {
      stop?.();
      stop = undefined;
      if (reduced.matches) {
        root.dataset.daypart = "day";
        stage.style.setProperty("--hr-p", "0");
        if (captionRef.current) captionRef.current.textContent = SCENE_LABEL.day;
        return;
      }
      stop = watchStage(stage, apply);
    };

    start();
    reduced.addEventListener("change", start);
    return () => {
      reduced.removeEventListener("change", start);
      stop?.();
    };
  }, []);

  return (
    <div className="hr-root">
      <SkipLink targetId="hours-main" />
      <header className="hr-bar">
        <a className="hr-mark" href="#hours-main">{FIRST}<span className="visually-hidden"> Kotamraju, home</span></a>
        <nav className="hr-links" aria-label="Sections">
          <a href="#hr-work">Work</a>
          <a href="#hr-decision">Decision</a>
          <a href="#hr-career">Career</a>
          <a href="#hr-contact">Contact</a>
        </nav>
        <div className="hr-bar__end">
          <a className="sc-askjump" href="#hr-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("hours-main")}>
        <section className="hr-stage" ref={stageRef} aria-labelledby="hr-name">
          <div className="hr-sticky">
            <div className="hr-hero">
              <div className="hr-hero__text">
                <h1 id="hr-name" className="hr-name">{IDENTITY.name}</h1>
                <p className="hr-lede">{IDENTITY.lede}</p>
                <Proof where="stage" />
                {/* One action in the hero. Résumé is the link above, and both sit together again in Write to me. */}
                <a className="th-btn th-btn--primary" href={EMAIL_HREF}>Email me</a>
              </div>
              <figure className="hr-plate">
                <div className="hr-sheet">
                  {ORDER.map((scene) => {
                    const plate = PLATES[scene];
                    const late = scene !== "day";
                    return (
                      <div key={scene} className="hr-layer" data-plate={plate.file}>
                        {!late || loaded ? (
                          /* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */
                          <img
                            className="hr-layer__art"
                            src={`/hours/${plate.file}-1280.webp`}
                            srcSet={srcSet(plate.file)}
                            sizes={PLATE_SIZES}
                            width={PLATE_WIDTH}
                            height={plate.height}
                            alt={plate.alt}
                            fetchPriority={scene === "day" ? "high" : undefined}
                            decoding="async"
                          />
                        ) : null}
                        <p className="hr-layer__caption">{plate.label}</p>
                      </div>
                    );
                  })}
                </div>
                <figcaption className="hr-caption">
                  <span className="hr-caption__name" ref={captionRef}>{SCENE_LABEL.day}</span>
                  <span className="hr-progress" aria-hidden="true">
                    <span className="hr-progress__fill" />
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>
        <Proof where="below" />

        <section className="hr-own" aria-labelledby="hr-own-h">
          <h2 id="hr-own-h" className="hr-statement">{IDENTITY.method}</h2>
          <div className="hr-own__base">
            <h3>{BASELINE.name}</h3>
            <p>{BASELINE.prose.medium}</p>
            <dl className="hr-figures">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt><span className="hr-figures__n">{s.value}</span> {s.label}</dt>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <Work />

        <section id="hr-decision" className="hr-decision" aria-labelledby="hr-decision-h">
          <div className="hr-decision__lead">
            <h2 id="hr-decision-h">{DECISION.title}</h2>
            {DECISION.quote ? <p className="hr-quote">&ldquo;{DECISION.quote.text}&rdquo;</p> : null}
          </div>
          <div>
            <dl className="hr-record">
              <div><dt>The problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>I chose</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="hr-more">
              <summary>Why the other way was tempting, and what this cost</summary>
              <dl className="hr-record">
                {DECISION.whyTempting ? <div><dt>Tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limit</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="hr-career" className="hr-career" aria-labelledby="hr-career-h">
          <h2 id="hr-career-h">Where I have worked</h2>
          <ol className="hr-roles">
            {CAREER.map((r) => (
              <li key={r.id}>
                <p className="hr-roles__when">{period(r.period)}</p>
                <h3>{r.title}</h3>
                <p className="hr-roles__org">{r.org}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="hr-contact" className="hr-contact" aria-labelledby="hr-contact-h">
          <div className="hr-contact__lead">
            <h2 id="hr-contact-h">Write to me</h2>
            <p>{AVAILABILITY}.</p>
            <CtaRow />
          </div>
          <div>
            <ul className="hr-contact__list">
              {CONTACT.map((c) => (
                <li key={c.k}>
                  <ContactLabel k={c.k} />
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {c.v}{c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                  </a>
                  {c.k === "Email" ? <CopyEmail /> : null}
                </li>
              ))}
            </ul>
            <AskAI id="hr-ask" />
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="hr-footer">
        <HoursSky />
        <BigName name={FIRST} className="hr-big" />
        <div className="hr-footer__line"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
