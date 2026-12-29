"use client";

import { useState } from "react";
import "./styles.css";
import {
  IDENTITY,
  EMAIL,
  EMAIL_HREF,
  PROJECTS,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  PIPELINE_STAGES,
  decisionById,
} from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Line, second pass: the page below the hall follows SPEC-page-2. Section 1
   is the hall placeholder with the owner's name as the one h1; section 2 is
   the belt with the five stages; section 3 is the gate with the Approve and
   Send back buttons; section 4 is the work rows; section 5 is the one
   decision; section 6 is the career; section 7 is the contact. */

const DECISION = decisionById("d-12");

/* The gate states and their headline. */
const GATE_HEADLINE: Record<string, string> = {
  stopped: "The line has stopped.",
  moving: "The line moves.",
  sentBack: "Sent back. The line waits.",
};

/* The squares on the belt rail: many over Bulletins, fewer over Triage and
   Analysis, one over Human review, one over Draft controls. */
const SQUARE_SETS: ReadonlyArray<{ id: string; n: number }> = [
  { id: "bulletins", n: 6 },
  { id: "triage", n: 3 },
  { id: "analysis", n: 3 },
  { id: "human review", n: 1 },
  { id: "draft controls", n: 1 },
];

type GateState = "stopped" | "moving" | "sentBack";

/* The section heading. The hall's only h1 is the owner's name. */
function SectionHead({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="ln-sec-head">
      <h2 id={`${id}-h`}>{children}</h2>
    </div>
  );
}

export default function LineHero() {
  const [gate, setGate] = useState<GateState>("stopped");

  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />
      <header className="ln-bar">
        <a href="#line-main" className="ln-mark">
          {IDENTITY.name.split(" ")[0]}
        </a>
        <nav className="ln-links" aria-label="Sections">
          <a href="#line-hall">Hall</a>
          <a href="#line-belt">Belt</a>
          <a href="#line-gate">Gate</a>
          <a href="#line-work">Work</a>
          <a href="#line-decision">Decision</a>
          <a href="#line-career">Career</a>
          <a href="#line-contact">Contact</a>
        </nav>
        <div className="ln-bar__end">
          <a className="sc-askjump" href="#line-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("line-main")}>
        {/* Section 1: the hall placeholder, 100svh, wall above and concrete
           floor below. The h1 is the owner's name, on two lines. */}
        <section id="line-hall" className="ln-hall">
          <div className="ln-hall__wall">
            <div className="ln-inner">
              <h1>{IDENTITY.name}</h1>
              <p className="ln-hall__role">{IDENTITY.method}</p>
            </div>
          </div>
          <div className="ln-hall__floor" aria-hidden="true" />
        </section>

        {/* Section 2: the belt. A green rail of 16 px with the cardboard
           squares, then the five stages below it. */}
        <section id="line-belt" className="ln-belt">
          <div className="ln-inner">
            <SectionHead id="line-belt">The belt</SectionHead>
          </div>
          <div className="ln-belt__track" aria-hidden="true">
            <div className="ln-belt__parcels">
              {SQUARE_SETS.map((set) => (
                <span key={set.id} className="ln-belt__rail-set">
                  {Array.from({ length: set.n }).map((_, i) => (
                    <span key={i} className="ln-belt__square" />
                  ))}
                </span>
              ))}
            </div>
            <div className="ln-belt__rail" />
          </div>
          <div className="ln-inner ln-belt__stages">
            <p className="ln-belt__note">The sequence is an illustration.</p>
            <ol className="ln-belt__stage-list">
              {PIPELINE_STAGES.map((s) => (
                <li key={s.id} className="ln-belt__stage">
                  <p className="ln-belt__stage-name">{s.plate}</p>
                  <p className="ln-belt__stage-title">{s.title}</p>
                  <p className="ln-belt__stage-text">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Section 3: the gate. The headline is aria-live; the yellow arm
           raises on Approve and stays down on Send back. */}
        <section id="line-gate" className="ln-gate">
          <div className="ln-inner ln-gate__inner">
            <h2 id="line-gate-h" className="visually-hidden">The gate</h2>
            <p className="ln-gate__headline" aria-live="polite">
              <span className="ln-gate__headline-sizer" aria-hidden="true">Sent back. The line waits.</span>
              <span className="ln-gate__headline-live">{GATE_HEADLINE[gate]}</span>
            </p>
            <div className="ln-gate__arm" aria-hidden="true">
              <span className="ln-gate__post" />
              <span className={`ln-gate__bar${gate === "moving" ? " is-raised" : ""}`} />
            </div>
            <div className="ln-gate__btns">
              <button
                type="button"
                className="ln-btn ln-btn--main"
                aria-pressed={gate === "moving"}
                onClick={() => setGate("moving")}
              >
                Approve
              </button>
              <button
                type="button"
                className="ln-btn"
                aria-pressed={gate === "sentBack"}
                onClick={() => setGate("sentBack")}
              >
                Send back
              </button>
            </div>
            <div className="ln-gate__runway" aria-hidden="true">
              <span className="ln-gate__runway-line" />
              <span className={`ln-gate__parcel${gate === "moving" ? " is-past" : ""}`} />
            </div>
          </div>
        </section>

        {/* Section 4: the work rows, one row per project across all 12
           columns. */}
        <section id="line-work" className="ln-work">
          <div className="ln-inner">
            <SectionHead id="line-work">Work</SectionHead>
            <ol className="ln-work__list">
              {PROJECTS.map((p) => (
                <li key={p.id} className="ln-work__row">
                  <div className="ln-work__fig">
                    {p.stat ? (
                      <>
                        <strong>{p.stat.value}</strong>
                        <span>{p.statLabel ?? p.stat.label}</span>
                      </>
                    ) : null}
                  </div>
                  <div className="ln-work__body">
                    <h3>{p.name}</h3>
                    <p>{p.prose.medium}</p>
                  </div>
                  <div className="ln-work__meta">
                    <span>{STATUS_LABEL[p.status]}</span>
                    <span>{p.stack.join(", ")}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Section 5: one decision. */}
        <section id="line-decision" className="ln-decision">
          <div className="ln-inner">
            <SectionHead id="line-decision">One decision</SectionHead>
            <div className="ln-decision__grid">
              <div className="ln-decision__left">
                <h3>{DECISION.title}</h3>
                <p>{DECISION.problem}</p>
              </div>
              <div className="ln-decision__right">
                <p className="ln-decision__choice-label">I chose</p>
                <p className="ln-decision__choice">{DECISION.decided}</p>
                <p className="ln-decision__rejected-label">I turned down</p>
                <p className="ln-decision__rejected">{DECISION.rejected}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: the career, four columns on desktop. */}
        <section id="line-career" className="ln-career">
          <div className="ln-inner">
            <SectionHead id="line-career">Career</SectionHead>
            <ol className="ln-career__list">
              {CAREER.map((r) => (
                <li key={r.id} className="ln-career__col">
                  <div className="ln-career__rule" aria-hidden="true" />
                  <p className="ln-career__period">{period(r.period)}</p>
                  <h3>{r.title}</h3>
                  <p className="ln-career__org">{r.org}</p>
                  <p>{r.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Section 7: contact. */}
        <section id="line-contact" className="ln-contact">
          <div className="ln-inner">
            <SectionHead id="line-contact">Contact</SectionHead>
            <p className="ln-contact__email">
              <a href={EMAIL_HREF}>{EMAIL}</a>
            </p>
            <ul className="ln-contact__list">
              {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                <li key={c.k}>
                  <ContactLabel k={c.k} />
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {c.v}
                  </a>
                </li>
              ))}
              <li>
                <a href="/experiments/">Experiments</a>
              </li>
            </ul>
            <CtaRow />
            <CopyEmail />
            <p className="ln-contact__avail">{AVAILABILITY}</p>
            <AskAI id="line-ask" />
            <p className="ln-colophon">
              {IDENTITY.name}, {CONTENT_REVISION.label}
            </p>
          </div>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
