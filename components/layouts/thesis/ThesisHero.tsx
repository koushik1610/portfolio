"use client";

import "./styles.css";
import type { ReactNode } from "react";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Thesis: the owner's opening statement at full display scale on one
   full-strength green ground, flush left in EB Garamond. Five phrases keep a
   dotted underline at rest and link to the work row or decision that proves
   them. Below, the decision record is set as an oversized two-page spread, not
   a coloured slab. Motion is CSS only: dotted evidence links rest underlined,
   and anchor jumps are smooth only when the visitor allows motion. */

const DECISION = decisionById("d-05");

/* The statement is read word for word from lib/profile.ts. Each phrase is
   located in that exact string at render time, so no word can drift from the
   shared copy. */
const STATEMENT = IDENTITY.bio.full;
const PROOF = [
  { phrase: "AWS security baseline", href: "#th-work-baseline" },
  { phrase: "giving them security rules before they write code", href: "#th-work-security-mcp" },
  { phrase: "writing the rules for the agents themselves", href: "#th-work-agent-controls" },
  { phrase: "I set the pass mark before I run the test", href: "#th-decision" },
  { phrase: "I say what failed", href: "#th-work-review-assistant" },
] as const;

function Statement() {
  const parts: ReactNode[] = [];
  let cursor = 0;
  PROOF.forEach((item, i) => {
    const at = STATEMENT.indexOf(item.phrase, cursor);
    if (at < 0) throw new Error(`Thesis: statement phrase not found: ${item.phrase}`);
    if (at > cursor) parts.push(STATEMENT.slice(cursor, at));
    parts.push(
      <a key={i} className="th-proof" href={item.href}>
        {item.phrase}
      </a>
    );
    cursor = at + item.phrase.length;
  });
  if (cursor < STATEMENT.length) parts.push(STATEMENT.slice(cursor));
  return <>{parts}</>;
}

export default function ThesisHero() {
  return (
    <div className="th-root">
      <SkipLink targetId="thesis-main" />
      <header className="th-bar">
        <a className="th-mark" href="#th-top">
          {IDENTITY.name}
        </a>
        <nav className="th-links" aria-label="Sections">
          <a href="#th-work">Work</a>
          <a href="#th-decision">Decision</a>
          <a href="#th-career">Career</a>
          <a href="#th-contact">Contact</a>
        </nav>
        <div className="th-bar__end">
          <a className="sc-askjump" href="#th-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("thesis-main")} className="th-main">
        <section id="th-top" className="th-hero" aria-labelledby="th-name">
          <div className="th-hero__head">
            <h1 id="th-name" className="th-name">
              {IDENTITY.name}
            </h1>
            <CtaRow className="th-hero__cta" />
          </div>
          <p className="th-statement">
            <Statement />
          </p>
        </section>

        <section id="th-work" className="th-section th-work" aria-labelledby="th-work-h">
          <div className="th-sec-head">
            <h2 id="th-work-h">Work</h2>
          </div>
          <div className="th-work-list">
            {PROJECTS.map((p) => (
              <article key={p.id} id={`th-work-${p.id}`} className="th-row">
                <div className="th-row__copy">
                  <h3 className="th-row__title">{p.name}</h3>
                  <p className="th-row__body">{p.prose.medium}</p>
                  <p className="th-row__meta">
                    {STATUS_LABEL[p.status]}. {p.stack.join(", ")}.
                  </p>
                  {p.stat ? (
                    <p className="th-row__stat">
                      <strong>{p.stat.value}</strong> <span>{p.statLabel ?? p.stat.label}</span>
                    </p>
                  ) : null}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, fixed size */}
                <img className="th-row__img" src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" />
              </article>
            ))}
          </div>
        </section>

        <section id="th-decision" className="th-decision" aria-labelledby="th-decision-h">
          <div className="th-decision__inner">
            <h2 id="th-decision-h" className="th-decision__title">
              {DECISION.title}
            </h2>
            <p className="th-decision__problem">{DECISION.problem}</p>
            <div className="th-decision__spread">
              <div className="th-decision__side">
                <h3>I chose</h3>
                <p>{DECISION.decided}</p>
              </div>
              <div className="th-decision__side">
                <h3>I turned down</h3>
                <p>{DECISION.rejected}</p>
                <p className="th-decision__why">
                  <span className="th-decision__why-label">Why it was tempting</span> {DECISION.whyTempting}
                </p>
              </div>
            </div>
            <dl className="th-decision__notes">
              <div>
                <dt>What it cost</dt>
                <dd>{DECISION.cost}</dd>
              </div>
              <div>
                <dt>Where it stops</dt>
                <dd>{DECISION.limitation}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="th-career" className="th-section" aria-labelledby="th-career-h">
          <div className="th-sec-head">
            <h2 id="th-career-h">Career</h2>
          </div>
          <ol className="th-roles">
            {CAREER.map((role) => (
              <li key={role.id} className="th-role">
                <p className="th-role__period">{period(role.period)}</p>
                <div className="th-role__main">
                  <h3>{role.title}</h3>
                  <p className="th-role__org">{role.org}</p>
                </div>
                <p className="th-role__note">{role.note}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="th-contact" className="th-section th-contact" aria-labelledby="th-contact-h">
          <h2 id="th-contact-h">{AVAILABILITY}</h2>
          <CtaRow />
          <ul className="th-contacts">
            {CONTACT.map((c) => (
              <li key={c.k}>
                <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <ContactLabel k={c.k} />
                  <span>{c.v}</span>
                  {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                </a>
              </li>
            ))}
          </ul>
          <CopyEmail />
          <AskAI id="th-ask" />
          <p className="th-colophon">
            {IDENTITY.name}. {CONTENT_REVISION.label}
          </p>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
