import "./styles.css";
import { Factory } from "./Factory";
import { IDENTITY, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Line: the Cloud Factory. A steel plant on the clouds at night builds buckets,
   servers, databases and keys. He inspects every one before it leaves for one of
   1,400 lights in the sky. Factory.tsx is the client boundary, plant.ts the
   rules, scene.ts the 3D, this file the page. */

const [FIRST, ...REST] = IDENTITY.name.split(" ");
const DECISION = decisionById("d-03");
const STOPS = ["security-mcp", "baseline", "toxic-combinations"].map(projectById);
const OTHERS = PROJECTS.filter((p) => !STOPS.includes(p));

export default function LineHero() {
  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />

      <header className="ln-nav">
        <div className="ln-nav__in container">
          <a className="ln-wordmark" href="#line-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
          <nav className="ln-nav__links" aria-label="Sections">
            <a href="#ln-line">The factory</a>
            <a href="#ln-play">Play</a>
            <a href="#ln-work">Work</a>
            <a href="#ln-contact">Contact</a>
          </nav>
          <a className="sc-askjump ln-askjump" href="#ln-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("line-main")}>
        <Factory
          checks={STATS.signatures.value}
          sky={
            <section className="ln-stop" data-stop aria-labelledby="ln-sky-h">
              <div className="container">
                <div className="ln-card ln-card--sky">
                  <h2 id="ln-sky-h">{STATS.awsDetectionScope.value} accounts</h2>
                  <p className="lead">{IDENTITY.method}</p>
                  <p>Each light up there is one of them.</p>
                </div>
              </div>
            </section>
          }
        >
          <section className="ln-stop ln-hero" data-stop aria-labelledby="ln-name">
            <div className="container ln-hero__in">
              <h1 id="ln-name" className="ln-name"><span>{FIRST}</span> <span>{REST.join(" ")}</span></h1>
              <p className="lead">{IDENTITY.lede}</p>
              <CtaRow />
            </div>
          </section>
          {STOPS.map((p, i) => (
            <section key={p.id} id={i === 0 ? "ln-line" : undefined} className="ln-stop" data-stop aria-labelledby={`ln-${p.id}-h`}>
              <div className="container">
                <div className="ln-card">
                  <h2 id={`ln-${p.id}-h`}>{p.name}</h2>
                  <p className="lead">{PROJECT_WHY[p.id].wrong}</p>
                  <p>{p.prose.medium}</p>
                </div>
              </div>
            </section>
          ))}
        </Factory>

        <section id="ln-work" className="ln-work" aria-labelledby="ln-work-h">
          <div className="container"><h2 id="ln-work-h">Also off the line</h2></div>
          <div className="ln-belt" role="region" aria-labelledby="ln-work-h" tabIndex={0}>
            <ul>
              {OTHERS.map((p) => (
                <li key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                  <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  <h3>{p.name}</h3>
                  <p>{PROJECT_WHY[p.id].wrong} {PROJECT_WHY[p.id].mattered}</p>
                  <p className="ln-status">{STATUS_LABEL[p.status]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ln-decision" aria-labelledby="ln-decision-h">
          <div className="container ln-split">
            <div>
              <h2 id="ln-decision-h">{DECISION.title}</h2>
              <p className="ln-problem">{DECISION.problem}</p>
            </div>
            <div>
              <dl className="ln-options">
                <div><dt>I built</dt><dd>{DECISION.decided}</dd></div>
                <div><dt>I turned down</dt><dd>{DECISION.rejected}</dd></div>
              </dl>
              <details className="ln-more">
                <summary>Why it was tempting, and what it costs</summary>
                <dl className="ln-options">
                  {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                  {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                  {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
                </dl>
              </details>
            </div>
          </div>
        </section>

        <section className="ln-career" aria-labelledby="ln-career-h">
          <div className="container ln-split">
            <h2 id="ln-career-h">Where I have worked</h2>
            <ol className="ln-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                  <p className="num ln-when">{period(r.period)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="ln-contact" className="ln-contact" aria-labelledby="ln-contact-h">
          <div className="container ln-split">
            <div className="ln-contact__main">
              <h2 id="ln-contact-h">Send something my way</h2>
              <p className="lead">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div className="ln-contact__side">
              <ul className="ln-links">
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
              <AskAI id="ln-ask" />
            </div>
          </div>
        </section>

        <SrSummary />
      </main>

      <footer className="ln-footer">
        <div className="container"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
