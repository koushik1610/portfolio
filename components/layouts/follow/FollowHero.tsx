import "./styles.css";
import { Portrait } from "./Portrait";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { BigName } from "@/components/layouts/_shared/BigName";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Follow: the owner stands beside the page the whole way down and looks at
   whatever the visitor is doing. Portrait.tsx is the client boundary, gaze.ts
   the maths, print.ts the shader, this file the page. */

const DECISION = decisionById("d-11");
const [FIRST, LAST] = IDENTITY.name.split(" ");

export default function FollowHero() {
  return (
    <div className="fw-root">
      <SkipLink targetId="follow-main" />

      <header className="fw-nav">
        <div className="fw-nav__in container">
          <a className="fw-wordmark" href="#follow-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="fw-nav__links" aria-label="Sections">
            <a href="#fw-work">Work</a>
            <a href="#fw-decision">Decision</a>
            <a href="#fw-career">Career</a>
            <a href="#fw-contact">Contact</a>
          </nav>
          <a className="sc-askjump fw-askjump" href="#fw-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("follow-main")}>
        <div className="fw-page container">
          <div className="fw-side"><Portrait /></div>
          <section className="fw-hero" aria-labelledby="fw-name">
            <h1 id="fw-name" className="fw-name"><span>{FIRST}</span> <span>{LAST}</span></h1>
            <p className="lead">{IDENTITY.lede}</p>
            <CtaRow />
          </section>

          <section className="fw-watch" aria-labelledby="fw-watch-h">
            <h2 id="fw-watch-h">I keep an eye on <span className="num">{STATS.awsDetectionScope.value}</span> AWS accounts</h2>
            <p className="lead">{IDENTITY.method}</p>
          </section>

          <section id="fw-work" className="fw-work" aria-labelledby="fw-work-h">
            <h2 id="fw-work-h">What I have built</h2>
            <ul className="fw-folders">
              {PROJECTS.map((p) => (
                <li key={p.id} className="fw-folder">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <div className="fw-pocket">
                    <h3>{p.name}</h3>
                    <p>{p.prose.short}</p>
                    <dl className="fw-why">
                      <div><dt>The problem</dt><dd>{PROJECT_WHY[p.id].wrong}</dd></div>
                      <div><dt>Why it mattered</dt><dd>{PROJECT_WHY[p.id].mattered}</dd></div>
                    </dl>
                    <p className="fw-status">{STATUS_LABEL[p.status]}</p>
                    {p.caveat ? <p className="fw-caveat">{p.caveat}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>

        <section id="fw-decision" className="fw-decision" aria-labelledby="fw-decision-h">
          <div className="fw-stack">
            <div>
              <h2 id="fw-decision-h">{DECISION.title}</h2>
              <p className="fw-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="fw-choice">
                <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="fw-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="fw-choice">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section id="fw-career" className="fw-career" aria-labelledby="fw-career-h">
          <div className="fw-stack">
            <h2 id="fw-career-h">Where I have worked</h2>
            <ol className="fw-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num fw-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        </div>

        <section id="fw-contact" className="fw-contact" aria-labelledby="fw-contact-h">
          <div className="container fw-split">
            <div className="fw-contact__lead">
              <h2 id="fw-contact-h">Say hello</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="fw-links">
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
              <AskAI id="fw-ask" />
            </div>
          </div>
          <BigName name={FIRST} className="fw-big" />
        </section>

        <SrSummary />
      </main>

      <footer className="fw-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
