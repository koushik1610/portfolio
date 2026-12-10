import "./styles.css";
import { Flow } from "./Flow";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { BigName } from "@/components/layouts/_shared/BigName";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Flow: a page of type with the owner standing in it, and the type makes room
   for him wherever he goes. Flow.tsx is the client boundary, wrap.ts the
   typesetting, this file the page. */

const DECISION = decisionById("d-10");
const FIRST = IDENTITY.name.split(" ")[0];
/* What he thinks about all day: each problem, then what he did about it, with
   the problem in the second colour. */
const TEXT = [IDENTITY.bio.medium, ...PROJECTS.map((p) => `${PROJECT_WHY[p.id].wrong.split(" ").map((w) => `*${w}*`).join(" ")} ${PROJECT_WHY[p.id].mattered}`), IDENTITY.hook].join(" ");

export default function FlowHero() {
  return (
    <div className="fl-root">
      <SkipLink targetId="flow-main" />
      <header className="fl-nav">
        <div className="fl-nav__in container">
          <a className="fl-wordmark" href="#flow-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="fl-nav__links" aria-label="Sections">
            <a href="#fl-work">Work</a>
            <a href="#fl-decision">Decision</a>
            <a href="#fl-career">Career</a>
            <a href="#fl-contact">Contact</a>
          </nav>
          <a className="sc-askjump fl-askjump" href="#fl-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("flow-main")}>
        <section className="fl-hero container" aria-labelledby="fl-name">
          <div className="fl-head">
            <h1 id="fl-name" className="fl-name">{IDENTITY.name}</h1>
            <div className="fl-say">
              <p>{IDENTITY.lede}</p>
              <CtaRow />
            </div>
          </div>
          <Flow text={TEXT} label="Koushik's portrait. Drag it, or use the arrow keys, and the words move out of the way." />
        </section>

        <section id="fl-work" className="fl-work" aria-labelledby="fl-work-h">
          <div className="container">
            <h2 id="fl-work-h">What I built, and why</h2>
            {PROJECTS.map((p) => (
              <article key={p.id} className="fl-item">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img className="fl-pic" src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                <h3>{p.name}</h3>
                <p className="fl-why"><span>{PROJECT_WHY[p.id].wrong}</span> {PROJECT_WHY[p.id].mattered}</p>
                <p className="fl-status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="fl-decision" className="fl-decision" aria-labelledby="fl-decision-h">
          <div className="container fl-split">
            <div>
              <h2 id="fl-decision-h">{DECISION.title}</h2>
              <p className="fl-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="fl-choice">
                <div><dt>I did this</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="fl-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="fl-choice">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section id="fl-career" className="fl-career" aria-labelledby="fl-career-h">
          <div className="container fl-split">
            <h2 id="fl-career-h">Where I have worked</h2>
            <ol className="fl-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="fl-contact" className="fl-contact" aria-labelledby="fl-contact-h">
          <div className="container fl-split">
            <div className="fl-contact__lead">
              <h2 id="fl-contact-h">Your turn to talk</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="fl-links">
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
              <AskAI id="fl-ask" />
            </div>
          </div>
          <BigName name={FIRST} className="fl-big" />
        </section>
        <SrSummary />
      </main>

      <footer className="fl-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
