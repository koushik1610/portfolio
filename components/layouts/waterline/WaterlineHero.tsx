import "./styles.css";
import { Water } from "./Water";
import { STATS } from "@/lib/stats";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Waterline: he stands in the water, and the work is under it. Water.tsx is the
   hero, wave.ts the surface, this file the page. */

const DECISION = decisionById("d-05");
const FACTS = [STATS.awsDetectionScope, STATS.signatures, STATS.newDetections] as const;
const [FIRST, LAST] = IDENTITY.name.split(" ");

export default function WaterlineHero() {
  return (
    <div className="wt-root">
      <SkipLink targetId="water-main" />
      <header className="wt-nav">
        <div className="wt-nav__in container">
          <a className="wt-wordmark" href="#water-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="wt-nav__links" aria-label="Sections">
            <a href="#wt-work">Work</a>
            <a href="#wt-decision">Decision</a>
            <a href="#wt-career">Career</a>
            <a href="#wt-contact">Contact</a>
          </nav>
          <a className="sc-askjump wt-askjump" href="#wt-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("water-main")}>
        <Water>
          <div className="wt-say">
          <h1 className="wt-name"><span>{FIRST}</span> <span>{LAST}</span></h1>
          <p className="wt-lede">{IDENTITY.lede}</p>
          <CtaRow />
          </div>
          <a className="wt-down" href="#wt-work">Most of my work is below the line</a>
        </Water>

        <section className="wt-facts" aria-label="In numbers">
          <dl className="container">
            {FACTS.map((f) => <div key={f.label}><dt>{f.label}</dt><dd className="num">{f.value}</dd></div>)}
          </dl>
        </section>

        <section id="wt-work" className="wt-work" aria-labelledby="wt-work-h">
          <div className="container">
            <h2 id="wt-work-h">Down here</h2>
            {PROJECTS.map((p) => (
              <article key={p.id} className="wt-item">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <div className="wt-shot"><img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" /></div>
                <div>
                  <h3>{p.name}</h3>
                  <p><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                  <p className="wt-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="wt-decision" className="wt-decision" aria-labelledby="wt-decision-h">
          <div className="container wt-decision__in">
            <h2 id="wt-decision-h">{DECISION.title}</h2>
            <dl className="wt-choice">
              <div><dt>The problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>What I did</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>What I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="wt-more">
              <summary>Why that was tempting, and what mine cost</summary>
              <dl className="wt-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="wt-career" className="wt-career" aria-labelledby="wt-career-h">
          <div className="container">
            <h2 id="wt-career-h">Where I have worked</h2>
            <ol className="wt-roles">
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

        <section id="wt-contact" className="wt-contact" aria-labelledby="wt-contact-h">
          <div className="container wt-split">
            <div className="wt-contact__lead">
              <h2 id="wt-contact-h">Come up for air</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="wt-links">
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
              <AskAI id="wt-ask" />
            </div>
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="wt-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
