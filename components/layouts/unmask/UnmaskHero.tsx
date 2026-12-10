import "./styles.css";
import { Unmask } from "./Unmask";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Unmask: a red poster of him, with the security view underneath. Unmask.tsx is
   the client boundary, scan.ts draws what is under it, this file is the page. */

const DECISION = decisionById("d-05");
const [FIRST, LAST] = IDENTITY.name.split(" ");

export default function UnmaskHero() {
  return (
    <div className="un-root">
      <SkipLink targetId="unmask-main" />
      <header className="un-nav">
        <div className="un-nav__in container">
          <a className="un-wordmark" href="#unmask-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="un-nav__links" aria-label="Sections">
            <a href="#un-work">Work</a>
            <a href="#un-decision">Decision</a>
            <a href="#un-career">Career</a>
            <a href="#un-contact">Contact</a>
          </nav>
          <a className="sc-askjump un-askjump" href="#un-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("unmask-main")}>
        <Unmask
          first={FIRST}
          last={LAST}
          say={<><p className="un-lede">{IDENTITY.lede}</p><CtaRow /></>}
          see={
            <div className="container un-see__in">
              <h2>I look for the way in. Then I close it.</h2>
              <p><strong className="num">{STATS.signatures.value}</strong> {STATS.signatures.label} across <strong className="num">{STATS.awsDetectionScope.value}</strong> {STATS.awsDetectionScope.label}.</p>
            </div>
          }
        />

        <section id="un-work" className="un-work" aria-labelledby="un-work-h">
          <div className="container">
            <h2 id="un-work-h">What was wrong, and what I did</h2>
            <ul className="un-list">
              {PROJECTS.map((p) => (
                <li key={p.id} className="un-item">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <div>
                    <h3>{p.name}</h3>
                    <p className="un-wrong">{PROJECT_WHY[p.id].wrong}</p>
                    <p>{PROJECT_WHY[p.id].mattered}</p>
                    <p className="un-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="un-decision" className="un-decision" aria-labelledby="un-decision-h">
          <div className="container un-split">
            <div>
              <h2 id="un-decision-h">{DECISION.title}</h2>
              <p className="un-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="un-choice">
                <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="un-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="un-choice">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section id="un-career" className="un-career" aria-labelledby="un-career-h">
          <div className="container un-split">
            <h2 id="un-career-h">Where I have worked</h2>
            <ol className="un-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num un-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="un-contact" className="un-contact" aria-labelledby="un-contact-h">
          <div className="container">
            <h2 id="un-contact-h">Found me</h2>
            <div className="un-split">
              <div className="un-contact__lead">
                <p className="lead">{AVAILABILITY}.</p>
                <CtaRow />
              </div>
              <div>
                <ul className="un-links">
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
                <AskAI id="un-ask" />
              </div>
            </div>
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="un-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
