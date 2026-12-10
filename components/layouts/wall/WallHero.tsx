import "./styles.css";
import { Flight } from "./Flight";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { BigName } from "@/components/layouts/_shared/BigName";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Wall: a round vault of screens with the owner at the end of it, dead centre.
   Scrolling flies down its axis, takes one project at a time off the wall, and
   opens one gate after each. Flight.tsx is the client
   boundary, path.ts the maths, scene.ts the 3D, this file the page. */

const DECISION = decisionById("d-11");
const FIRST = IDENTITY.name.split(" ")[0];
const picture = (id: string) => `/work/${id}.webp`;

export default function WallHero() {
  return (
    <div className="wl-root">
      <SkipLink targetId="wall-main" />

      <header className="wl-nav">
        <div className="wl-nav__in container">
          <a className="wl-wordmark" href="#wall-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="wl-nav__links" aria-label="Sections">
            <a href="#wl-work">Work</a>
            <a href="#wl-decision">Decision</a>
            <a href="#wl-career">Career</a>
            <a href="#wl-contact">Contact</a>
          </nav>
          <a className="sc-askjump wl-askjump" href="#wl-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("wall-main")}>
        <Flight pictures={PROJECTS.map((p) => picture(p.id))}>
          <section className="wl-hero" data-stop aria-labelledby="wl-name">
            <div className="container wl-hero__in">
              <h1 id="wl-name" className="wl-name">{IDENTITY.name}</h1>
              <div className="wl-hero__say">
                <p className="lead">{IDENTITY.lede}</p>
                <CtaRow />
              </div>
            </div>
          </section>

          {PROJECTS.map((p, i) => (
            <section key={p.id} id={i === 0 ? "wl-work" : undefined} className="wl-stop" data-stop aria-labelledby={`wl-${p.id}`}>
              <div className="container">
                <div className="wl-note">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img className="wl-shot" src={picture(p.id)} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <h2 id={`wl-${p.id}`}>{p.name}</h2>
                  <dl className="wl-why">
                    <div><dt>The problem</dt><dd>{PROJECT_WHY[p.id].wrong}</dd></div>
                    <div><dt>Why it mattered</dt><dd>{PROJECT_WHY[p.id].mattered}</dd></div>
                  </dl>
                  <p className="wl-status">{STATUS_LABEL[p.status]}{p.caveat ? <span>{p.caveat}</span> : null}</p>
                </div>
              </div>
            </section>
          ))}

          <section className="wl-stop wl-stop--end" data-stop aria-labelledby="wl-end-h">
            <div className="container">
              <div className="wl-note">
                <h2 id="wl-end-h">Every gate, and the person behind them</h2>
                <p className="lead">{IDENTITY.method}</p>
                <a className="th-btn" href="#wl-contact">Get in touch</a>
              </div>
            </div>
          </section>
        </Flight>

        <section id="wl-decision" className="wl-decision" aria-labelledby="wl-decision-h">
          <div className="container wl-split">
            <div>
              <h2 id="wl-decision-h">{DECISION.title}</h2>
              <p className="wl-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="wl-choice">
                <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="wl-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="wl-choice">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section id="wl-career" className="wl-career" aria-labelledby="wl-career-h">
          <div className="container wl-split">
            <h2 id="wl-career-h">Where I have worked</h2>
            <ol className="wl-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num wl-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="wl-contact" className="wl-contact" aria-labelledby="wl-contact-h">
          <div className="container wl-split">
            <div className="wl-contact__lead">
              <h2 id="wl-contact-h">Say hello</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div>
              <ul className="wl-links">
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
              <AskAI id="wl-ask" />
            </div>
          </div>
          <BigName name={FIRST} className="wl-big" />
        </section>

        <SrSummary />
      </main>

      <footer className="wl-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
