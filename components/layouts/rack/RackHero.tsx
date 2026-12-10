import "./styles.css";
import { Teardown } from "./Teardown";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, PORTRAITS, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Rack: a security appliance that comes apart as you scroll. Four of its layers
   are four real pieces of work; the fifth part is the gate in front of the cloud. Teardown.tsx is the client
   boundary, machine.ts is the maths, scene.ts is the 3D, this file is the page. */

const BASELINE = projectById("baseline");
const STOPS = [
  { id: "chassis", project: BASELINE, title: "The chassis is the AWS baseline", extra: "Everything else bolts to it." },
  { id: "memory", project: projectById("security-mcp"), title: "The vault holds the rules AI agents read", extra: null },
  { id: "accelerators", project: projectById("attack-research-pipeline"), title: "The accelerators research attacks", extra: null },
  { id: "controller", project: projectById("iam-review"), title: "The controller reviews IAM policies", extra: null },
] as const;
const PICTURED = STOPS.map((s) => ({ id: s.id, project: s.project }));
const OTHERS = PROJECTS.filter((p) => !PICTURED.some((s) => s.project.id === p.id));
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const DECISION = decisionById("d-04");

export default function RackHero() {
  return (
    <div className="rk-root">
      <SkipLink targetId="rack-main" />

      <header className="rk-nav">
        <div className="rk-nav__in container">
          <a className="rk-wordmark" href="#rack-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="rk-nav__links" aria-label="Sections">
            <a href="#rk-inside">Inside</a>
            <a href="#rk-work">Parts</a>
            <a href="#rk-career">Career</a>
            <a href="#rk-contact">Contact</a>
          </nav>
          <a className="sc-askjump rk-askjump" href="#rk-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("rack-main")}>
        <Teardown
          hook={IDENTITY.hook}
          hero={
            <section className="rk-hero" data-stop aria-labelledby="rk-name">
              <h1 id="rk-name" className="rk-name container">{IDENTITY.name}</h1>
              <div className="container rk-hero__say">
                <p className="lead">{IDENTITY.lede}</p>
                <CtaRow />
              </div>
            </section>
          }
        >
          {STOPS.map((s, i) => (
            <section key={s.id} id={i === 0 ? "rk-inside" : undefined} className="rk-stop" data-stop aria-labelledby={`rk-${s.id}-h`}>
              <div className="container">
                <div className="rk-note">
                  <h2 id={`rk-${s.id}-h`}>{s.title}</h2>
                  <p>{s.project.prose.medium}</p>
                  {s.extra ? <p className="rk-extra">{s.extra}</p> : null}
                </div>
              </div>
            </section>
          ))}
        </Teardown>

        <section className="rk-own" aria-labelledby="rk-own-h">
          <div className="container rk-own__in">
            <h2 id="rk-own-h">{IDENTITY.method}</h2>
            <dl className="rk-figs">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd className="rk-fig num">{s.value}</dd>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="rk-work" className="rk-work" aria-labelledby="rk-work-h">
          <div className="container">
            <h2 id="rk-work-h">The parts, up close</h2>
            <ul className="rk-parts">
              {PICTURED.map(({ id, project }) => (
                <li key={id} className={`rk-part rk-part--${id}`}>
                  <img src={`/rack/${id}.webp`} alt="" width={900} height={640} loading="lazy" decoding="async" />
                  <div>
                    <h3>{project.name}</h3>
                    <p>{project.prose.short}</p>
                    {project.caveat ? <p className="rk-caveat">{project.caveat}</p> : null}
                    <p className="rk-status">{STATUS_LABEL[project.status]}</p>
                  </div>
                </li>
              ))}
            </ul>
            <ul className="rk-others">
              {OTHERS.map((p) => (
                <li key={p.id}>
                  <h3>{p.name}</h3>
                  <p>{p.prose.short}</p>
                  {p.caveat ? <p className="rk-caveat">{p.caveat}</p> : null}
                  <p className="rk-status">{STATUS_LABEL[p.status]}</p>
                </li>
              ))}
            </ul>
            <p className="rk-legal">I drew this machine to explain the work. It is not a picture of Yahoo hardware.</p>
          </div>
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

        <section id="rk-career" className="rk-career" aria-labelledby="rk-career-h">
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
              <h2 id="rk-contact-h">Behind the gate, a person</h2>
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
