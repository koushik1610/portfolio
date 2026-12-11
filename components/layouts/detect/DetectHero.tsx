import "./styles.css";
import { Dial, type Facts } from "./Dial";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { BigName } from "@/components/layouts/_shared/BigName";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Detect: the visitor holds the dial he is paid to set. Dial.tsx is the client
   boundary, alarms.ts what goes off and when, this file the page. */

const DECISION = decisionById("d-11");
const BASELINE = projectById("baseline");
const REST = PROJECTS.filter((p) => p.id !== BASELINE.id);
const [FIRST, LAST] = IDENTITY.name.split(" ");
const FACTS: Facts = {
  title: ["", IDENTITY.shortTitle],
  detections: [STATS.signatures.value, STATS.signatures.label],
  accounts: [STATS.awsDetectionScope.value, STATS.awsDetectionScope.label],
  years: [STATS.cloudYears.value, STATS.cloudYears.label],
};

export default function DetectHero() {
  return (
    <div className="dt-root">
      <SkipLink targetId="detect-main" />
      <header className="dt-nav">
        <div className="dt-nav__in container">
          <a className="dt-wordmark" href="#detect-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="dt-nav__links" aria-label="Sections">
            <a href="#dt-work">Work</a>
            <a href="#dt-decision">Decision</a>
            <a href="#dt-career">Career</a>
            <a href="#dt-contact">Contact</a>
          </nav>
          <a className="sc-askjump dt-askjump" href="#dt-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("detect-main")}>
        <Dial facts={FACTS}>
          <h1 className="dt-name"><span>{FIRST}</span> <span>{LAST}</span></h1>
          <p className="dt-lede">{IDENTITY.lede}</p>
          <CtaRow />
        </Dial>

        <section className="dt-story" aria-labelledby="dt-story-h">
          <div className="container dt-story__in">
            <p className="dt-big num" aria-hidden="true"><b>{STATS.newDetections.label}</b>{STATS.newDetections.value}</p>
            <div>
              <h2 id="dt-story-h">Finding that mark is my job</h2>
              <p className="lead">{BASELINE.prose.medium}</p>
            </div>
          </div>
        </section>

        <section id="dt-work" className="dt-work" aria-labelledby="dt-work-h">
          <div className="container dt-work__in">
            <h2 id="dt-work-h">Other things I caught</h2>
            {REST.map((p) => (
              <article key={p.id} className="dt-item">
                <div className="dt-shot" data-status={p.status}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <p className="dt-tag"><b>{STATUS_LABEL[p.status]}</b></p>
                </div>
                <h3>{p.name}</h3>
                <p><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                {p.caveat ? <p className="dt-caveat">{p.caveat}</p> : null}
              </article>
            ))}
          </div>
        </section>

        <section id="dt-decision" className="dt-decision" aria-labelledby="dt-decision-h">
          <div className="container dt-decision__head">
            <h2 id="dt-decision-h">{DECISION.title}</h2>
            <p>{DECISION.problem}</p>
          </div>
          <div className="dt-halves">
            <div className="dt-half dt-half--no"><h3>The easy way out</h3><p>{DECISION.rejected}</p></div>
            <div className="dt-half dt-half--yes"><h3>What I did</h3><p>{DECISION.decided}</p></div>
          </div>
          <div className="container">
            <details className="dt-more">
              <summary>Why the easy way was tempting, and what mine costs</summary>
              <dl>
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="dt-career" className="dt-career" aria-labelledby="dt-career-h">
          <div className="container">
            <h2 id="dt-career-h">Where I have worked</h2>
            <ol className="dt-roles">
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

        <section id="dt-contact" className="dt-contact" aria-labelledby="dt-contact-h">
          <div className="container dt-split">
            <div className="dt-contact__lead">
              <h2 id="dt-contact-h">You should email me. That one is true.</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="dt-links">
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
              <AskAI id="dt-ask" />
            </div>
          </div>
          <BigName name={FIRST} className="dt-bigname" />
        </section>
        <SrSummary />
      </main>

      <footer className="dt-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
