import "./styles.css";
import type { CSSProperties } from "react";
import { Film } from "./Film";
import { IDENTITY, PROJECTS, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";

/* Orb, restored 2026-12-10 from 0fd182b^. Same page, same look; the facts now
   come from lib/profile.ts and lib/stats.ts like every other theme's. */

const DECISION = decisionById("d-04");
const AREAS = [
  { name: "Detection engineering", id: "baseline" },
  { name: "IAM privilege analysis", id: "iam-review" },
  { name: "AI security tooling", id: "security-mcp" },
  { name: "Cloud attack paths", id: "toxic-combinations" },
  { name: "Security research", id: "attack-research-pipeline" },
].map((a) => ({ name: a.name, text: projectById(a.id).prose.medium }));
const FIGURES = [STATS.signatures, STATS.awsDetectionScope, STATS.escalationPaths, STATS.cloudYears];
const SECTIONS = [["Home", "#orb-main"], ["Work", "#work"], ["About", "#about-bio"], ["Contact", "#contact"]] as const;
const WORK = ["baseline", "iam-review", "attack-research-pipeline", "security-mcp"].map(projectById);
const REST = PROJECTS.filter((p) => !WORK.includes(p));
const nth = (i: number) => String(i + 1).padStart(2, "0");

export default function OrbHero() {
  return (
    <div className="ath-root">
      <SkipLink targetId="orb-main" />
      <header className="ath-nav">
        <a href="#orb-main" className="ath-logo">Koushik<span className="ath-reg" aria-hidden="true">®</span></a>
        <nav className="ath-nav-links" aria-label="Sections">
          {SECTIONS.map(([t, href]) => <a key={t} href={href} className="ath-nav-link">{t}</a>)}
        </nav>
        <div className="ath-nav-end">
          <a className="sc-askjump" href="#orb-ask">Ask an AI</a>
          <NextThemeButton />
          <a href="#work" className="ath-nav-cta">View Work</a>
        </div>
      </header>

      <main {...skipTarget("orb-main")}>
        <section className="ath-hero">
          <Film />
          <div className="ath-hero-content">
            <p className="ath-eyebrow">Security Engineering · AI Systems · Cloud Architecture</p>
            <h1 className="ath-headline">
              {IDENTITY.name.split(" ").map((w, i) => (
                <span key={w}>{i ? " " : ""}<span className="ath-w"><span style={{ "--i": i } as CSSProperties}>{w}</span></span></span>
              ))}
            </h1>
            <p className="ath-tagline">Beyond noise, <em>I build</em> what holds.</p>
            <p className="ath-hero-desc">{IDENTITY.lede} {IDENTITY.method}</p>
            <CtaRow />
          </div>
        </section>

        <div className="ath-bio-sheet">
          <section id="about-bio" className="ath-bio-section" aria-labelledby="orb-about-h">
            <div>
              <p className="ath-bio-label">About</p>
              <h2 id="orb-about-h" className="ath-bio-quote">Security systems that <em>find what others miss</em> and hold under pressure.</h2>
            </div>
            <div>
              <p className="ath-bio-text">{IDENTITY.bio.full}</p>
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
              <h2 id="orb-build-h" className="ath-expertise-title">What I Build</h2>
              <span className="ath-expertise-count" aria-hidden="true">05 areas</span>
            </div>
            <div className="ath-expertise-grid">
              {AREAS.map((a, i) => (
                <div key={a.name} className="ath-exp-card">
                  <span className="ath-exp-num" aria-hidden="true">{nth(i)}</span>
                  <h3 className="ath-exp-name">{a.name}</h3>
                  <p className="ath-exp-desc">{a.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="work" className="ath-projects-section" aria-labelledby="orb-work-h">
          <div className="ath-projects-inner">
            <div className="ath-projects-header"><h2 id="orb-work-h" className="ath-projects-title">Selected Work</h2></div>
            {[...WORK, ...REST].map((p, i) => (
              <div key={p.id} className="ath-project-row">
                <span className="ath-proj-num" aria-hidden="true">{nth(i)}</span>
                <div className="ath-proj-info">
                  <h3 className="ath-proj-name">{p.name}</h3>
                  <p className="ath-proj-desc">{p.prose.short}{p.caveat ? ` ${p.caveat}` : ""}</p>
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
              <p className="ath-bio-label">One decision</p>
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
          <p className="ath-contact-label">Let&apos;s connect</p>
          <h2 id="orb-contact-h" className="ath-contact-heading">Open to Principal and Staff <em>security engineering</em> roles.</h2>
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
