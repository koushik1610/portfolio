import "./styles.css";
import {
  IDENTITY,
  PROJECTS,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  decisionById,
  projectById,
} from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import Badge, { ACCESS, breakAt } from "./Badge";

/* An access badge on a lanyard. The badge is HTML: the photograph, the name, the
   title, the employer, and an Access list built from the projects whose status
   is "shipped". No badge number, no barcode, no clearance level: none of them exist.
   The badge and its state live in ./Badge.tsx; this file is the page around it. */

const BASELINE = projectById("baseline");
const DECISION = decisionById("d-05");

export default function BadgeHero() {
  return (
    <div className="bd-root">
      <SkipLink targetId="badge-main" />

      <header className="bd-nav">
        <div className="container bd-nav__in">
          <a className="bd-wordmark" href="#badge-main">KK</a>
          <nav className="bd-nav__links" aria-label="Sections">
            <a href="#bd-work">Work</a>
            <a href="#bd-decision">Decision</a>
            <a href="#bd-career">Career</a>
            <a href="#bd-contact">Contact</a>
          </nav>
          <a className="sc-askjump bd-askjump" href="#bd-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("badge-main")} className="bd-main">
        <section className="bd-hero" aria-labelledby="bd-name">
          <div className="container bd-hero__in">
            <div className="bd-hero__who">
              <h1 id="bd-name">{IDENTITY.name}</h1>
              <p className="lead">{IDENTITY.lede}</p>
              <CtaRow />
            </div>
            <Badge />
          </div>
        </section>

        <section className="bd-own" aria-labelledby="bd-own-h">
          <div className="container">
            <div className="bd-head">
              <h2 id="bd-own-h">{BASELINE.name}</h2>
              <p className="lead">{IDENTITY.method}</p>
            </div>
            <dl className="bd-figs">
              {[STATS.awsDetectionScope, STATS.signatures].map((s) => (
                <div className="bd-fig bd-surface" key={s.label}>
                  <dt>{s.label}</dt>
                  <dd className="bd-fig__value num">{s.value}</dd>
                  <dd className="bd-fig__context">{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="bd-work" className="bd-work" aria-labelledby="bd-work-h">
          <div className="container">
            <div className="bd-head">
              <h2 id="bd-work-h">What I have built</h2>
              <p className="lead">
                {ACCESS.length} of {PROJECTS.length} shipped. The badge lists those, and only those.
              </p>
            </div>
            {/* Set like the access log behind the badge: one entry per project, its
                status in words. Explicit roles keep the table a table when a narrow
                screen restacks its rows. */}
            <div className="bd-logcard bd-surface">
            <table className="bd-entries">
              <caption className="visually-hidden">Projects and their build status</caption>
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">What it covers</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {PROJECTS.map((p) => (
                  <tr key={p.id} className={`bd-entry bd-entry--${p.status}`}>
                    <th scope="row" className="bd-entry__name">{p.name}</th>
                    <td className="bd-entry__body">
                      <p>{p.prose.short}</p>
                      {p.caveat ? <p className="bd-entry__caveat">{p.caveat}</p> : null}
                    </td>
                    <td className="bd-entry__state">{STATUS_LABEL[p.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </section>

        <section id="bd-decision" className="bd-decision" aria-labelledby="bd-decision-h">
          <div className="container">
            <div className="bd-head">
              <h2 id="bd-decision-h">{DECISION.title}</h2>
              <p className="lead">{DECISION.problem}</p>
            </div>
            <dl className="bd-choice">
              <div>
                <dt>Decided</dt>
                <dd>{DECISION.decided}</dd>
              </div>
              <div>
                <dt>Rejected</dt>
                <dd>{DECISION.rejected}</dd>
              </div>
            </dl>
            <details className="bd-more">
              <summary>Why the rejected option was tempting, and what this one costs</summary>
              <dl className="bd-more__body">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="bd-career" className="bd-career" aria-labelledby="bd-career-h">
          <div className="container">
            <h2 id="bd-career-h" className="bd-career__h">Where I have worked</h2>
            {/* The badges held before this one, newest first. */}
            <ol className="bd-passes">
              {CAREER.map((r) => (
                <li key={r.id} className={r.current ? "bd-pass bd-surface is-current" : "bd-pass bd-surface"}>
                  <p className="bd-pass__when num">{period(r.period)}</p>
                  <h3>{r.title}</h3>
                  <p className="bd-pass__org">{r.org}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="bd-contact" className="bd-contact" aria-labelledby="bd-contact-h">
          <div className="container bd-contact__in">
            <div className="bd-contact__main">
              <h2 id="bd-contact-h">Write to me</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            {/* The back of the badge, laid flat. */}
            <div className="bd-pass bd-surface bd-contact__pass">
              <p className="bd-badge__label">If found, write to</p>
              <ul className="bd-links">
                {CONTACT.map((c) => (
                  <li key={c.k}>
                    <ContactLabel k={c.k} />
                    <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {breakAt(c.v)}
                      {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                    </a>
                    {c.k === "Email" ? <CopyEmail /> : null}
                  </li>
                ))}
              </ul>
            </div>
            <AskAI id="bd-ask" className="bd-ask" headingLevel={2} />
          </div>
        </section>

        <SrSummary />
      </main>

      <footer className="bd-footer">
        <div className="container bd-footer__in">
          <p>{IDENTITY.name}</p>
          <p>{CONTENT_REVISION.label}</p>
        </div>
      </footer>
    </div>
  );
}
