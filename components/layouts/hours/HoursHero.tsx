import "./styles.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { IDENTITY, EMAIL_HREF, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { DAYPARTS, daypartOf, type Daypart } from "@/lib/daypart";
import { withViewTransition } from "@/lib/rotation";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { BigName } from "@/components/layouts/_shared/BigName";
import { HoursSky } from "./HoursSky";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Hours: the page follows the visitor's clock from light to dark. The owner's
   ink sketch (2026-12-17) has three panels; each one is a part of the day.
   At a desk for working hours, standing for the evening, falling for late
   night. When the visitor's clock crosses into the next part, the new ground
   spreads from the clock line (styles.css, in the page's one View Transition).
   Reference, study only: brandonyasin.com. No code or assets taken. */

const PLATES: Record<Daypart, { file: string; label: string; alt: string; height: number }> = {
  day: { file: "desk", label: "Working hours", alt: "Ink sketch of Koushik at a desk, typing on a laptop, a mug beside it", height: 657 },
  evening: { file: "standing", label: "Evening", alt: "Ink sketch of Koushik standing, one hand in a pocket, looking up", height: 647 },
  night: { file: "falling", label: "Late night", alt: "Ink sketch of Koushik falling backwards through empty space, arms flung out", height: 657 },
};
const PLATE_WIDTH = 1500;
const WIDTHS = [390, 780, 1280, 1500];
const srcSet = (file: string) => WIDTHS.map((w) => `/hours/${file}-${w}.webp ${w}w`).join(", ");
/* The plate crops its picture with object-fit: cover, so the picture is wider
   than its box: about 90vw on a wide screen, 170vw on a phone. */
const PLATE_SIZES = "(min-width: 1024px) 90vw, 170vw";

const DECISION = decisionById("d-11");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST] = IDENTITY.name.split(" ");
const CASES = PROJECTS.map((p) => ({ ...p, why: PROJECT_WHY[p.id] }));

const clockFormat = () => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const hourFormat = () => new Intl.DateTimeFormat(undefined, { hour: "numeric" });
/** "6 AM to 5 PM" in the visitor's own clock style. */
function rangeOf(index: number): string {
  const fmt = hourFormat();
  const at = (h: number) => fmt.format(new Date(2000, 0, 1, h));
  return `${at(DAYPARTS[index][1])} to ${at(DAYPARTS[(index + 1) % DAYPARTS.length][1])}`;
}

function preload(part: Daypart): Promise<void> {
  const img = new Image();
  img.sizes = PLATE_SIZES;
  img.srcset = srcSet(PLATES[part].file);
  return img.decode().catch(() => {});
}

/** Keeps the clock line and the daypart current, minute by minute. A change of
 *  daypart runs the wipe from the clock line. */
function useVisitorClock() {
  const [now, setNow] = useState(() => new Date());
  const [part, setPart] = useState<Daypart>(() => daypartOf(new Date().getHours()));
  const clockRef = useRef<HTMLTimeElement>(null);
  const partRef = useRef(part);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.daypart = partRef.current;
    const wipeTo = async (next: Daypart) => {
      partRef.current = next;
      await preload(next);
      const box = clockRef.current?.getBoundingClientRect();
      const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
      const y = box ? box.top + box.height / 2 : 0;
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.style.setProperty("--hr-wipe-at", `${x}px ${y}px`);
      root.style.setProperty("--hr-wipe-r", `${Math.ceil(r)}px`);
      withViewTransition("hr-wiping", () => {
        flushSync(() => setPart(next));
        root.dataset.daypart = next;
      }, () => {
        root.style.removeProperty("--hr-wipe-at");
        root.style.removeProperty("--hr-wipe-r");
      });
    };
    let timer = 0;
    const tick = () => {
      const t = new Date();
      setNow(t);
      const next = daypartOf(t.getHours());
      if (next !== partRef.current) void wipeTo(next);
      timer = window.setTimeout(tick, 60_000 - (t.getSeconds() * 1000 + t.getMilliseconds()) + 20);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return { now, part, clockRef };
}

function Plate({ part, now, clockRef }: ReturnType<typeof useVisitorClock>) {
  const plate = PLATES[part];
  return (
    <figure className="hr-plate">
      <div className="hr-plate__sheet" data-plate={plate.file}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img key={plate.file} className="hr-plate__art" src={`/hours/${plate.file}-1280.webp`} srcSet={srcSet(plate.file)} sizes={PLATE_SIZES} width={PLATE_WIDTH} height={plate.height} alt={plate.alt} fetchPriority="high" decoding="async" />
      </div>
      <figcaption className="hr-plate__caption">
        <p className="hr-clock">
          <time ref={clockRef} dateTime={now.toISOString()}>{clockFormat().format(now)}</time> where you are. {plate.label}.
        </p>
        <ol className="hr-day" aria-label="The drawing follows your clock">
          {DAYPARTS.map(([id], i) => (
            <li key={id} className="hr-day__part" aria-current={id === part ? "time" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
              <img src={`/hours/${PLATES[id].file}-390.webp`} width={390} height={Math.round((PLATES[id].height * 390) / PLATE_WIDTH)} alt="" decoding="async" />
              <span className="hr-day__label">{PLATES[id].label}</span>
              <span className="hr-day__range">{rangeOf(i)}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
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
  const clock = useVisitorClock();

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
        <section className="hr-hero" aria-labelledby="hr-name">
          <div className="hr-hero__text">
            <h1 id="hr-name" className="hr-name">{IDENTITY.name}</h1>
            <p className="hr-lede">{IDENTITY.lede}</p>
            <p className="hr-proof"><span className="hr-num">{FIGURES[1].value}</span> {FIGURES[1].label} across <span className="hr-num">{FIGURES[0].value}</span> {FIGURES[0].label}. The <a href="/resume/">résumé</a> has the rest.</p>
            {/* One action in the hero. Résumé is the link above, and both sit together again in Write to me. */}
            <a className="th-btn th-btn--primary" href={EMAIL_HREF}>Email me</a>
          </div>
          <Plate {...clock} />
        </section>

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
