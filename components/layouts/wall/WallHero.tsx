import "./styles.css";
import { Screens } from "./Screens";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { BigName } from "@/components/layouts/_shared/BigName";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Wall: 1,400 screens, one for each account, that together show his face. An
   attack breaks the face apart, and each project pushes it back until he is
   whole. Screens.tsx is the client boundary, spread.ts the maths, scene.ts the
   3D, this file the page. */

const DECISION = decisionById("d-11");
const FIRST = IDENTITY.name.split(" ")[0];
/* In the order they push the attack back. */
const PUSHES = ["baseline", "iam-review", "toxic-combinations", "agent-controls"].map(projectById);
const OTHERS = PROJECTS.filter((p) => !PUSHES.includes(p));

export default function WallHero() {
  return (
    <div className="wl-root">
      <SkipLink targetId="wall-main" />

      <header className="wl-nav">
        <div className="wl-nav__in container">
          <a className="wl-wordmark" href="#wall-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="wl-nav__links" aria-label="Sections">
            <a href="#wl-attack">The attack</a>
            <a href="#wl-try">Try it</a>
            <a href="#wl-work">Work</a>
            <a href="#wl-contact">Contact</a>
          </nav>
          <a className="sc-askjump wl-askjump" href="#wl-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("wall-main")}>
        <Screens
          end={
            <div className="wl-note wl-note--end">
              <h2 id="wl-try-h">Whole again</h2>
              <p className="lead">{IDENTITY.method}</p>
            </div>
          }
        >
          <section className="wl-hero" data-stop aria-labelledby="wl-name">
            <div className="container wl-hero__in">
              <h1 id="wl-name" className="wl-name">{IDENTITY.name}</h1>
              <div className="wl-hero__say">
                <p className="lead">{IDENTITY.lede}</p>
                <CtaRow />
              </div>
            </div>
          </section>

          <section id="wl-attack" className="wl-stop" data-stop aria-labelledby="wl-attack-h">
            <div className="container">
              <div className="wl-note">
                <h2 id="wl-attack-h">It starts with one account</h2>
                <p>I look after {STATS.awsDetectionScope.value} of them, and every screen here is one. Break into one, and the next is closer than you would like.</p>
              </div>
            </div>
          </section>

          {PUSHES.map((p) => (
            <section key={p.id} className="wl-stop" data-stop aria-labelledby={`wl-${p.id}`}>
              <div className="container">
                <div className="wl-note">
                  <h2 id={`wl-${p.id}`}>{p.name}</h2>
                  <p>{p.prose.medium}</p>
                </div>
              </div>
            </section>
          ))}
        </Screens>

        <section id="wl-work" className="wl-work" aria-labelledby="wl-work-h">
          <div className="container">
            <h2 id="wl-work-h">Off the wall, also mine</h2>
            <ul className="wl-others">
              {OTHERS.map((p) => (
                <li key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <div>
                    <h3>{p.name}</h3>
                    <p>{PROJECT_WHY[p.id].wrong} {PROJECT_WHY[p.id].mattered}</p>
                    <p className="wl-status">{STATUS_LABEL[p.status]}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wl-decision" aria-labelledby="wl-decision-h">
          <div className="container">
            <h2 id="wl-decision-h">{DECISION.title}</h2>
            <p className="wl-problem">{DECISION.problem}</p>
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
        </section>

        <section className="wl-career" aria-labelledby="wl-career-h">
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
