import "./styles.css";
import { Door } from "./Door";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Lock: a door the visitor picks, and he is behind it. Door.tsx is the hero,
   pins.ts the lock, this file the page. */

const DECISION = decisionById("d-01");
const STORY = projectById("iam-review");
const REST = PROJECTS.filter((p) => p.id !== STORY.id);
const [FIRST, LAST] = IDENTITY.name.split(" ");

export default function LockHero() {
  return (
    <div className="lk-root">
      <SkipLink targetId="lock-main" />
      <header className="lk-nav">
        <div className="lk-nav__in container">
          <a className="lk-wordmark" href="#lock-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="lk-nav__links" aria-label="Sections">
            <a href="#lk-work">Work</a>
            <a href="#lk-decision">Decision</a>
            <a href="#lk-career">Career</a>
            <a href="#lk-contact">Contact</a>
          </nav>
          <a className="sc-askjump lk-askjump" href="#lk-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("lock-main")}>
        <div className="lk-stage">
          <div className="lk-say">
          <h1 className="lk-name"><span>{FIRST}</span> <span>{LAST}</span></h1>
          <p className="lk-lede">{IDENTITY.lede}</p>
          <CtaRow />
          </div>
          <Door claim="I pick my own locks first" proof={`${STORY.prose.short} ${STORY.stat?.value} ${STORY.statLabel}.`} />
        </div>

        <section className="lk-story" aria-labelledby="lk-story-h">
          <div className="container">
            <h2 id="lk-story-h">{STORY.name}</h2>
            <p className="lead">{STORY.prose.full}</p>
          </div>
        </section>

        <section id="lk-work" className="lk-work" aria-labelledby="lk-work-h">
          <div className="container">
            <h2 id="lk-work-h">More locks, tested</h2>
            <div className="lk-rail">
              {REST.map((p) => (
                <article key={p.id} className="lk-tag">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <div className="lk-shot"><img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" /></div>
                  <h3>{p.name}</h3>
                  <p><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                  <p className="lk-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="lk-decision" className="lk-decision" aria-labelledby="lk-decision-h">
          <div className="container lk-decision__in">
            <h2 id="lk-decision-h">{DECISION.title}</h2>
            <dl className="lk-choice">
              <div><dt>The problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>What I did</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>What I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="lk-more">
              <summary>Why that was tempting, and what mine cost</summary>
              <dl className="lk-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="lk-career" className="lk-career" aria-labelledby="lk-career-h">
          <div className="container">
            <h2 id="lk-career-h">Where I have worked</h2>
            <ol className="lk-roles">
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

        <section id="lk-contact" className="lk-contact" aria-labelledby="lk-contact-h">
          <div className="container lk-split">
            <div className="lk-contact__lead">
              <h2 id="lk-contact-h">Here is the key</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="lk-links">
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
              <AskAI id="lk-ask" />
            </div>
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="lk-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
