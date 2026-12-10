import "./styles.css";
import { Heist } from "./Heist";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, PORTRAITS, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Rack: the Heist. A five-floor house cut open, with customer data in the vault
   at the bottom. A burglar climbs down through it, and each floor is a piece of
   his work that catches them. Heist.tsx is the client boundary, rules.ts the
   rules, scene.ts the 3D, this file the page. */

/* From the top floor down, with how that floor catches them. */
const FLOORS = [
  { project: projectById("baseline"), how: "57 alarms go off at once." },
  { project: projectById("iam-review"), how: "That key does not open that door." },
  { project: projectById("toxic-combinations"), how: "The window was open. The ladder was out. Apart, nobody minds." },
  { project: projectById("agent-controls"), how: "Asking a robot nicely gets you 16 bars." },
];
const OTHERS = PROJECTS.filter((p) => !FLOORS.some((f) => f.project === p));
const DECISION = decisionById("d-04");

export default function RackHero() {
  return (
    <div className="rk-root">
      <SkipLink targetId="rack-main" />

      <header className="rk-nav">
        <div className="rk-nav__in container">
          <a className="rk-wordmark" href="#rack-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="rk-nav__links" aria-label="Sections">
            <a href="#rk-in">Break in</a>
            <a href="#rk-vault">The vault</a>
            <a href="#rk-work">Work</a>
            <a href="#rk-contact">Contact</a>
          </nav>
          <a className="sc-askjump rk-askjump" href="#rk-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("rack-main")}>
        <Heist
          hook={IDENTITY.hook}
          end={
            <section className="rk-stop rk-stop--end" data-stop aria-labelledby="rk-end-h">
              <div className="container">
                <div className="rk-note">
                  <h2 id="rk-end-h">Five floors, and any one can fail</h2>
                  <p className="lead">That is why there are five.</p>
                  <p>{IDENTITY.method}</p>
                </div>
              </div>
            </section>
          }
        >
          <section className="rk-hero" data-stop aria-labelledby="rk-name">
            <div className="container rk-hero__in">
              <h1 id="rk-name" className="rk-name">{IDENTITY.name}</h1>
              <p className="lead">{IDENTITY.lede}</p>
              <CtaRow />
            </div>
          </section>
          {FLOORS.map(({ project, how }, i) => (
            <section key={project.id} id={i === 0 ? "rk-in" : undefined} className="rk-stop" data-stop aria-labelledby={`rk-${project.id}-h`}>
              <div className="container">
                <div className="rk-note">
                  <h2 id={`rk-${project.id}-h`}>{project.name}</h2>
                  <p className="lead">{how}</p>
                  <p>{project.prose.medium}</p>
                </div>
              </div>
            </section>
          ))}
        </Heist>

        <section id="rk-work" aria-labelledby="rk-work-h">
          <h2 id="rk-work-h" className="visually-hidden">More work</h2>
          {OTHERS.map((p, i) => (
            <article key={p.id} className={`rk-band rk-band--${i + 1}`}>
              <div className="container rk-band__in">
                <div>
                  <h3>{p.name}</h3>
                  <p className="lead">{PROJECT_WHY[p.id].wrong}</p>
                  <p>{p.prose.medium}</p>
                  <p className="rk-status">{STATUS_LABEL[p.status]}</p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
              </div>
            </article>
          ))}
        </section>

        <section className="rk-decision" aria-labelledby="rk-decision-h">
          <div className="container rk-split">
            <div>
              <h2 id="rk-decision-h">{DECISION.title}</h2>
              <p className="rk-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="rk-choice">
                <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="rk-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="rk-choice">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section className="rk-career" aria-labelledby="rk-career-h">
          <div className="container rk-split">
            <h2 id="rk-career-h">Where I have worked</h2>
            <ol className="rk-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num rk-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="rk-contact" className="rk-contact" aria-labelledby="rk-contact-h">
          <div className="container rk-contact__in">
            <div className="rk-contact__main">
              <h2 id="rk-contact-h">The front door works too</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
              <ul className="rk-links">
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
              <AskAI id="rk-ask" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
            <img className="rk-me" src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} loading="lazy" decoding="async" />
          </div>
        </section>

        <SrSummary />
      </main>

      <footer className="rk-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
