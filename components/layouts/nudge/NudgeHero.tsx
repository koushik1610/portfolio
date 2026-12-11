import "./styles.css";
import { Room } from "./Room";
import { Robot } from "./Robot";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Nudge: 24 AI agents with their backs to him, and the hint that turned them
   round. Room.tsx is the client boundary, crowd.ts the counts, this file the page. */

const DECISION = decisionById("d-10");
/* The hero already tells the rules story, so the strip starts after it. */
const STORY = projectById("security-mcp");
const REST = PROJECTS.filter((p) => p.id !== STORY.id);
/* They all come to see him off. One still is not listening. */
const LINE = [0, 1, 2, 0, 2, 1, 0, 1, 2, 1] as const;

export default function NudgeHero() {
  return (
    <div className="ng-root">
      <SkipLink targetId="nudge-main" />
      <header className="ng-nav">
        <div className="ng-nav__in container">
          <a className="ng-wordmark" href="#nudge-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="ng-nav__links" aria-label="Sections">
            <a href="#ng-work">Work</a>
            <a href="#ng-decision">Decision</a>
            <a href="#ng-career">Career</a>
            <a href="#ng-contact">Contact</a>
          </nav>
          <a className="sc-askjump ng-askjump" href="#ng-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("nudge-main")}>
        <Room>
          <h1 className="ng-name">{IDENTITY.name}</h1>
          <p className="ng-lede">{IDENTITY.lede}</p>
          <CtaRow />
        </Room>

        <section className="ng-story" aria-labelledby="ng-story-h">
          <div className="container">
            <h2 id="ng-story-h">Good tools, and nobody looked</h2>
            <p className="lead">{STORY.prose.full}</p>
          </div>
        </section>

        <section id="ng-work" className="ng-work" aria-labelledby="ng-work-h">
          <div className="container"><h2 id="ng-work-h">Six more problems I stayed with</h2></div>
          <div className="ng-strip" role="region" aria-label="Projects, scrolls sideways" tabIndex={0}>
            {REST.map((p) => (
              <article key={p.id} className="ng-card">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <div className="ng-shot"><img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" /></div>
                <h3>{p.name}</h3>
                <p><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                <p className="ng-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="ng-decision" className="ng-decision" aria-labelledby="ng-decision-h">
          <div className="container ng-decision__in">
            <h2 id="ng-decision-h">{DECISION.title}</h2>
            <dl className="ng-choice">
              <div><dt>The problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>What I did</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>What I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="ng-more">
              <summary>Why that was tempting, and what mine cost</summary>
              <dl className="ng-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="ng-career" className="ng-career" aria-labelledby="ng-career-h">
          <div className="container">
            <h2 id="ng-career-h">Where I have worked</h2>
            <ol className="ng-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <p className="num">{period(r.period)}</p>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="ng-contact" className="ng-contact" aria-labelledby="ng-contact-h">
          <div className="container ng-split">
            <div className="ng-contact__lead">
              <h2 id="ng-contact-h">You looked. Now say hello.</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="ng-links">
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
              <AskAI id="ng-ask" />
            </div>
          </div>
          <div className="ng-line" aria-hidden="true">
            {LINE.map((shape, i) => <div key={i} className="ng-bot" data-here="true" data-turned={i !== LINE.length - 1}><Robot shape={shape} look={1} deaf={i === LINE.length - 1} /></div>)}
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="ng-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
