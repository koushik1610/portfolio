import "./styles.css";
import { Ride } from "./Ride";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, PIPELINE_STAGES, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Line: the attack-research pipeline as a tilt-shift model factory. Scrolling
   rides down the line, from bulletins to the owner at the review desk, and ends
   on the whole line with its bottleneck. Ride.tsx is the client boundary and
   loads the 3D scene; sim.ts is the simulation; this file is the page. */

const [FIRST, ...REST] = IDENTITY.name.split(" ");
const PIPELINE = projectById("attack-research-pipeline");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const DECISION = decisionById("d-03");
const OTHERS = PROJECTS.filter((p) => p.id !== PIPELINE.id && p.id !== BASELINE.id);
const [BULLETINS, TRIAGE, ANALYSIS, REVIEW, CONTROLS] = PIPELINE_STAGES;

const STOPS = [
  { ...BULLETINS, extra: null },
  { ...TRIAGE, extra: null },
  { ...ANALYSIS, extra: null },
  { ...REVIEW, extra: IDENTITY.hook },
];

export default function LineHero() {
  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />

      <header className="ln-nav">
        <div className="ln-nav__in container">
          <a className="ln-wordmark" href="#line-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="ln-nav__links" aria-label="Sections">
            <a href="#ln-line">The line</a>
            <a href="#ln-work">Work</a>
            <a href="#ln-career">Career</a>
            <a href="#ln-contact">Contact</a>
          </nav>
          <a className="sc-askjump ln-askjump" href="#ln-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("line-main")}>
        <Ride>
          <section className="ln-stop ln-hero" data-stop aria-labelledby="ln-name">
            <div className="container ln-hero__in">
              <h1 id="ln-name" className="ln-name"><span>{FIRST}</span> <span>{REST.join(" ")}</span></h1>
              <p className="lead">{IDENTITY.lede}</p>
              <CtaRow />
            </div>
          </section>
          {STOPS.map((s, i) => (
            <section key={s.id} id={i === 0 ? "ln-line" : undefined} className="ln-stop" data-stop aria-labelledby={`ln-${s.id}-h`}>
              <div className="ln-card container">
                <div className="ln-card__in">
                  <h2 id={`ln-${s.id}-h`}>{s.title}</h2>
                  <p>{s.text}</p>
                  {i === 0 ? <p>This is my {PIPELINE.name.toLowerCase()}, built as a model plant. Attacks go in as bugs, and controls come out as locks.</p> : null}
                  {s.extra ? <p className="ln-hook">{s.extra}</p> : null}
                </div>
              </div>
            </section>
          ))}
        </Ride>

        <section className="ln-out" aria-labelledby="ln-out-h">
          <div className="container ln-split">
            <h2 id="ln-out-h">{CONTROLS.title}</h2>
            <div className="ln-prose">
              <p>{PIPELINE.prose.full}</p>
              <p className="ln-status">{STATUS_LABEL[PIPELINE.status]}</p>
            </div>
          </div>
        </section>

        <section className="ln-own" aria-labelledby="ln-own-h">
          <div className="container">
            <div className="ln-split">
              <h2 id="ln-own-h">{BASELINE.name}</h2>
              <p className="lead">{IDENTITY.method}</p>
            </div>
            <dl className="ln-figs">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd className="ln-fig num">{s.value}</dd>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="ln-work" className="ln-work" aria-labelledby="ln-work-h">
          <div className="container">
            <h2 id="ln-work-h">Also on the floor</h2>
            <ul className="ln-projects">
              {OTHERS.map((p) => (
                <li key={p.id}>
                  <h3>{p.name}</h3>
                  <div>
                    <p>{p.prose.short}</p>
                    {p.caveat ? <p className="ln-caveat">{p.caveat}</p> : null}
                  </div>
                  <p className="ln-status">{STATUS_LABEL[p.status]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ln-decision" aria-labelledby="ln-decision-h">
          <div className="container">
            <h2 id="ln-decision-h">{DECISION.title}</h2>
            <p className="ln-problem">{DECISION.problem}</p>
            <dl className="ln-choice">
              <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="ln-more">
              <summary>Why it was tempting, and what it costs</summary>
              <dl className="ln-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="ln-career" className="ln-career" aria-labelledby="ln-career-h">
          <div className="container ln-split">
            <h2 id="ln-career-h">Where I have worked</h2>
            <ol className="ln-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num ln-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="ln-contact" className="ln-contact" aria-labelledby="ln-contact-h">
          <div className="container ln-split">
            <div className="ln-contact__main">
              <h2 id="ln-contact-h">Write to me</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div className="ln-contact__side">
              <ul className="ln-links">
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
              <AskAI id="ln-ask" />
            </div>
          </div>
        </section>

        <SrSummary />
      </main>

      <footer className="ln-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
