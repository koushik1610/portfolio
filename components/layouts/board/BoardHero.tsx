import "./styles.css";
import { Evidence } from "./Evidence";
import { Thread } from "./Thread";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Board: a wall of evidence. Evidence.tsx is the hero, Thread.tsx strings the
   pictures together, string.ts is the string itself, this file the page. */

const DECISION = decisionById("d-12");
const STORY = projectById("toxic-combinations");
const [FIRST, LAST] = IDENTITY.name.split(" ");
const REST = PROJECTS.filter((p) => p.id !== STORY.id);

export default function BoardHero() {
  return (
    <div className="bd-root">
      <SkipLink targetId="board-main" />
      <header className="bd-nav">
        <div className="bd-nav__in container">
          <a className="bd-wordmark" href="#board-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="bd-nav__links" aria-label="Sections">
            <a href="#bd-work">Work</a>
            <a href="#bd-decision">Decision</a>
            <a href="#bd-career">Career</a>
            <a href="#bd-contact">Contact</a>
          </nav>
          <a className="sc-askjump bd-askjump" href="#bd-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("board-main")}>
        <Evidence>
          <h1 className="bd-name"><span>{FIRST}</span> <span>{LAST}</span></h1>
          <p className="bd-lede">{IDENTITY.lede}</p>
          <CtaRow />
        </Evidence>

        <section className="bd-story" aria-labelledby="bd-story-h">
          <div className="container">
            <h2 id="bd-story-h">{STORY.name}</h2>
            <p className="lead">{STORY.prose.full}</p>
          </div>
        </section>

        <section id="bd-work" className="bd-work" aria-labelledby="bd-work-h">
          <div className="container">
            <h2 id="bd-work-h">Everything else I have connected</h2>
            <div className="bd-wall">
              {REST.map((p) => (
                <article key={p.id} className="bd-item">
                  <div className="bd-paper bd-photo">
                    <i className="bd-pin" />
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                    <h3>{p.name}</h3>
                  </div>
                  <p><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                  <p className="bd-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="bd-decision" className="bd-decision" aria-labelledby="bd-decision-h">
          <div className="container">
            <h2 id="bd-decision-h">{DECISION.title}</h2>
            <p className="bd-problem">{DECISION.problem}</p>
            <div className="bd-notes">
              <div className="bd-paper bd-note"><i className="bd-pin" /><h3>What I did</h3><p>{DECISION.decided}</p></div>
              <div className="bd-paper bd-note bd-note--no"><h3>What I turned down</h3><p>{DECISION.rejected}</p></div>
            </div>
            <details className="bd-more">
              <summary>Why that was tempting, and what mine cost</summary>
              <dl className="bd-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="bd-career" className="bd-career" aria-labelledby="bd-career-h">
          <div className="container">
            <h2 id="bd-career-h">Where I have worked</h2>
            <ol className="bd-roles">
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

        <section id="bd-contact" className="bd-contact" aria-labelledby="bd-contact-h">
          <Thread className="container bd-split">
            <div className="bd-paper bd-contact__lead">
              <i className="bd-pin" />
              <h2 id="bd-contact-h">Now connect me to your team</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div className="bd-paper bd-contact__ways">
              <i className="bd-pin" />
              <ul className="bd-links">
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
              <AskAI id="bd-ask" />
            </div>
          </Thread>
        </section>
        <SrSummary />
      </main>

      <footer className="bd-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
