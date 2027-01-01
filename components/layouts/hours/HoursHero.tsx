import "./styles.css";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { IDENTITY, EMAIL_HREF, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { Disc, Ground } from "./HoursSky";
import { useFall } from "./useFall";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Hours: one day in one fall. The owner's three ink drawings are cut out of
   their paper and travel with the text. He works at the desk in front of his
   name, stands up beside the statement while its words fill in, goes over,
   and falls past every project and role while day turns to night. He lands
   back at the desk, next to the letter. The scroll position is the only input
   (travel.ts, useFall.ts). Under reduced motion nothing is pinned or moved and
   each drawing rests in the text. References, study only, no code, art or text
   taken: "My portfolio is a free fall" and "The chair passed QA" (saved reels). */

const DECISION = decisionById("d-11");
const FIGURES = [STATS.signatures, STATS.awsDetectionScope];
const [FIRST, ...REST] = IDENTITY.name.split(" ");
const WORDS = IDENTITY.method.split(" ");

const ART = {
  desk: { w: 990, h: 607, half: 495, alt: "Ink drawing of Koushik at a desk, typing on a laptop, a mug beside it" },
  standing: { w: 505, h: 633, half: 252, alt: "Ink drawing of Koushik standing, one hand in a pocket, looking up" },
  falling: { w: 1015, h: 627, half: 507, alt: "Ink drawing of Koushik falling backwards through empty space, arms flung out" },
} as const;
type Drawing = keyof typeof ART;

/** One drawing: the cut-out, over its loose ink. The ink is a mask filled with
 *  the text colour, so splashes stay visible when the ground goes dark. */
function Ink({ of, sizes, first, still, alt = true }: { of: Drawing; sizes: string; first?: boolean; still?: boolean; alt?: boolean }) {
  const a = ART[of];
  return (
    <span className={still ? "hr-ink hr-ink--still" : "hr-ink"} style={{ "--ink": `url(/hours/${of}-ink.webp)`, aspectRatio: `${a.w} / ${a.h}` } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
      <img src={`/hours/${of}-cut-${a.w}.webp`} srcSet={`/hours/${of}-cut-${a.half}.webp ${a.half}w, /hours/${of}-cut-${a.w}.webp ${a.w}w`} sizes={sizes} width={a.w} height={a.h} alt={alt ? a.alt : ""} fetchPriority={first ? "high" : undefined} loading={still ? "lazy" : undefined} decoding="async" />
    </span>
  );
}

/** A sheet of paper and, beside it, the open space the figure falls through. */
function Row({ side, turn, tilt, wide, children }: { side: "left" | "right"; turn: number; tilt: number; wide?: boolean; children: ReactNode }) {
  return (
    <div className="hr-row" data-side={side} data-wide={wide ? "" : undefined}>
      <span className="hr-slot" data-r={turn} aria-hidden="true" />
      <div className="hr-row__sheet"><div className="hr-sheet" data-tilt={tilt}>{children}</div></div>
    </div>
  );
}

const TURNS = [18, -14, 24, -20, 12, -26, 16];

export default function HoursHero() {
  const root = useRef<HTMLDivElement>(null);
  useFall(root);

  return (
    <div className="hr-root" ref={root}>
      <SkipLink targetId="hours-main" />

      <div className="hr-sky" aria-hidden="true">
        <span className="hr-sky__dusk" data-hr="dusk" />
        <span className="hr-sky__night" data-hr="night" />
        <span className="hr-sky__disc" data-hr="sun"><Disc className="hr-sun" /></span>
        <span className="hr-sky__disc" data-hr="moon"><Disc className="hr-moon" /></span>
      </div>
      <div className="hr-fall">
        <div className="hr-faller" data-hr="faller"><Ink of="falling" sizes="(min-width: 768px) 40vw, 70vw" /></div>
      </div>

      <header className="hr-bar">
        <a className="hr-mark" href="#hours-main">{FIRST}<span className="visually-hidden"> {REST.join(" ")}, home</span></a>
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
          <h1 id="hr-name" className="hr-name" data-hr="name"><span className="hr-name__first">{FIRST}</span> <span className="hr-name__last">{REST.join(" ")}</span></h1>
          <div className="hr-hero__desk"><Ink of="desk" sizes="(min-width: 768px) 66vw, 118vw" first /></div>
          <div className="hr-hero__text">
            <p className="hr-lede">{IDENTITY.lede}</p>
            {/* One action in the hero. Both sit together again in Write to me. */}
            <a className="th-btn th-btn--primary" href={EMAIL_HREF}>Email me</a>
          </div>
        </section>

        <section className="hr-own" data-hr="own" aria-labelledby="hr-own-h">
          <div className="hr-own__pin" data-hr="pin">
            <div className="hr-own__text">
              <h2 id="hr-own-h" className="hr-statement" data-hr="words" style={{ "--n": WORDS.length } as CSSProperties}>
                {WORDS.map((word, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{word}{i < WORDS.length - 1 ? " " : ""}</span>)}
              </h2>
              <dl className="hr-figures">
                {FIGURES.map((s) => (
                  <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
                ))}
              </dl>
            </div>
            <div className="hr-stand" data-hr="stand">
              <span className="hr-stand__shade" data-hr="shade" aria-hidden="true" />
              <div className="hr-stand__body" data-hr="body"><Ink of="standing" sizes="(min-width: 768px) 40vw, 60vw" /></div>
            </div>
          </div>
        </section>

        <section id="hr-work" className="hr-work" data-hr="work" aria-labelledby="hr-work-h">
          <h2 id="hr-work-h">Work</h2>
          <Ink of="falling" sizes="60vw" still alt={false} />
          {PROJECTS.map((p, i) => (
            <Row key={p.id} side={i % 2 ? "right" : "left"} turn={TURNS[i % TURNS.length]} tilt={i % 2 ? 0.8 : -0.8}>
              <article className="hr-case" aria-labelledby={`hr-case-${p.id}`}>
                <h3 id={`hr-case-${p.id}`}>{p.name}</h3>
                <p className="hr-case__why"><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                <p className="hr-case__text">{p.prose.medium}</p>
                <dl className="hr-facts">
                  <div><dt>Status</dt><dd>{STATUS_LABEL[p.status]}</dd></div>
                  {p.stat ? <div><dt>Figure</dt><dd><span className="hr-num">{p.stat.value}</span> {p.statLabel ?? p.stat.label}</dd></div> : null}
                  {p.caveat ? <div><dt>Caveat</dt><dd>{p.caveat}</dd></div> : null}
                </dl>
              </article>
            </Row>
          ))}
        </section>

        <section id="hr-decision" className="hr-decision" aria-labelledby="hr-decision-h">
          <Row side="right" turn={34} tilt={0.5} wide>
            <h2 id="hr-decision-h">{DECISION.title}</h2>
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
          </Row>
        </section>

        <section id="hr-career" className="hr-career" data-hr="career" aria-labelledby="hr-career-h">
          <span className="hr-slot hr-slot--lead" data-r={-10} aria-hidden="true" />
          <h2 id="hr-career-h">Where I have worked</h2>
          <div className="hr-career__path">
            <svg className="hr-thread" data-hr="line" viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path pathLength="1" d="M50 0C50 30 24 24 24 50S76 110 76 150S24 210 24 250S76 310 76 350S50 380 50 400" />
            </svg>
            {CAREER.map((r, i) => (
              <Row key={r.id} side={i % 2 ? "right" : "left"} turn={[372, 340, 384, 366][i % 4]} tilt={i % 2 ? 1.1 : -1.1}>
                <p className="hr-role__when">{period(r.period)}</p>
                <h3>{r.title}</h3>
                <p className="hr-role__org">{r.org}</p>
                {r.note ? <p className="hr-role__note">{r.note}</p> : null}
              </Row>
            ))}
          </div>
        </section>

        <section id="hr-contact" className="hr-contact" aria-labelledby="hr-contact-h">
          <div className="hr-contact__sheet"><div className="hr-sheet" data-tilt={-0.6}>
            <h2 id="hr-contact-h">Write to me</h2>
            <p>{AVAILABILITY}.</p>
            <CtaRow />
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
          </div></div>
          <div className="hr-contact__desk" data-hr="desk"><Ink of="desk" sizes="(min-width: 1024px) 46vw, 100vw" alt={false} /></div>
        </section>
        <SrSummary />
      </main>

      <footer className="hr-footer">
        <Ground />
        <div className="hr-footer__line"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
