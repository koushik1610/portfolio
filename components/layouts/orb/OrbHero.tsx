import "./styles.css";
import type { CSSProperties } from "react";
import { Film } from "./Film";
import { IDENTITY, PROJECTS, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";

/* Orb, restored 2026-12-10 from 0fd182b^. Same page, same look; the facts now
   come from lib/profile.ts and lib/stats.ts like every other theme's. */

const DECISION = decisionById("d-04");
const AREAS = [
  { name: "Cloud detection", id: "baseline" },
  { name: "AI agent security", id: "agent-controls" },
  { name: "Secure by default", id: "security-mcp" },
  { name: "Identity and access", id: "iam-review" },
  { name: "Security reviews", id: "review-assistant" },
].map((a) => ({ name: a.name, text: projectById(a.id).prose.short }));
/* The first two sentences of the bio: who and what I own. The AI-agent half is
   already in the hero sentence and in What I build, and the screen stays near
   80 words. */
const BIO = IDENTITY.bio.full.split(/(?<=\.)\s+/).slice(0, 2).join(" ");
const FIGURES = [STATS.signatures, STATS.awsDetectionScope, STATS.newDetections, STATS.cloudYears];
const SECTIONS = [["Home", "#orb-main"], ["Work", "#work"], ["About", "#about-bio"], ["Contact", "#contact"]] as const;

export default function OrbHero() {
  return (
    <div className="ath-root">
      <SkipLink targetId="orb-main" />
      <header className="ath-nav">
        <a href="#orb-main" className="ath-logo">Koushik</a>
        <nav className="ath-nav-links" aria-label="Sections">
          {/* Home is left out up here: the wordmark beside it already goes there. */}
          {SECTIONS.slice(1).map(([t, href]) => <a key={t} href={href} className="ath-nav-link">{t}</a>)}
        </nav>
        <div className="ath-nav-end">
          <a className="sc-askjump" href="#orb-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("orb-main")}>
        <section className="ath-hero">
          <Film />
          <div className="ath-hero-content">
            <h1 className="ath-headline">
              {IDENTITY.name.split(" ").map((w, i) => (
                <span key={w}>{i ? " " : ""}<span className="ath-w"><span style={{ "--i": i } as CSSProperties}>{w}</span></span></span>
              ))}
            </h1>
            <p className="ath-hero-desc">{IDENTITY.lede} {IDENTITY.method}</p>
            <CtaRow />
          </div>
        </section>

        <div className="ath-bio-sheet">
          <section id="about-bio" className="ath-bio-section" aria-labelledby="orb-about-h">
            <div>
              <h2 id="orb-about-h" className="ath-bio-quote">Cloud defenses built to hold, and tested until they do</h2>
            </div>
            <div>
              <p className="ath-bio-text">{BIO}</p>
              <dl className="ath-bio-stats">
                {FIGURES.map((s) => (
                  <div key={s.label} className="ath-stat">
                    <dd className="ath-stat-num">{s.value}</dd>
                    <dt className="ath-stat-label">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        </div>

        <section className="ath-expertise-section" aria-labelledby="orb-build-h">
          <div className="ath-expertise-inner">
            <div className="ath-expertise-header">
              <h2 id="orb-build-h" className="ath-expertise-title">What I build</h2>
            </div>
            <div className="ath-expertise-grid">
              {AREAS.map((a) => (
                <div key={a.name} className="ath-exp-card">
                  <h3 className="ath-exp-name">{a.name}</h3>
                  <p className="ath-exp-desc">{a.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="work" className="ath-projects-section" aria-labelledby="orb-work-h">
          <div className="ath-projects-inner">
            <div className="ath-projects-header"><h2 id="orb-work-h" className="ath-projects-title">Selected work</h2></div>
            {PROJECTS.map((p) => (
              <div key={p.id} className="ath-project-row">
                <div className="ath-proj-info">
                  <h3 className="ath-proj-name">{p.name}</h3>
                  {/* The one-line summary is in What I Build above; a row keeps only what a reader must not miss. */}
                  {p.caveat ? <p className="ath-proj-desc">{p.caveat}</p> : null}
                </div>
                <div className="ath-proj-tags"><span className="ath-proj-tag">{STATUS_LABEL[p.status]}</span></div>
                <div className="ath-proj-metric">
                  {p.stat ? <><span className="ath-proj-metric-num">{p.stat.value}</span><span className="ath-proj-metric-label">{p.statLabel ?? p.stat.label}</span></> : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="ath-bio-sheet">
          <section className="ath-bio-section" aria-labelledby="orb-decision-h">
            <div>
              <h2 id="orb-decision-h" className="ath-bio-quote">{DECISION.title}</h2>
            </div>
            <div>
              <h3 className="ath-dec-head">I built</h3>
              <p className="ath-bio-text">{DECISION.decided}</p>
              <h3 className="ath-dec-head">I turned down</h3>
              <p className="ath-bio-text">{DECISION.rejected}</p>
            </div>
          </section>
        </div>

        <section id="contact" className="ath-contact" aria-labelledby="orb-contact-h">
          <h2 id="orb-contact-h" className="ath-contact-heading">Open to Principal and Staff security engineering roles</h2>
          <p className="visually-hidden">{AVAILABILITY}.</p>
          <div className="ath-contact-links">
            {CONTACT.map((c) => (
              <a key={c.k} href={c.href} className="ath-contact-link" {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {c.k}{c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
              </a>
            ))}
            <CopyEmail />
          </div>
          <AskAI id="orb-ask" />
          <p className="ath-contact-label">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
        </section>
        <SrSummary />
      </main>

      <nav className="ath-mobile-nav" aria-label="Jump to a section">
        {SECTIONS.map(([t, href]) => <a key={t} href={href} className="ath-mobile-nav-link">{t}</a>)}
      </nav>
    </div>
  );
}
