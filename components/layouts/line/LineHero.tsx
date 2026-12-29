"use client";

import { useState } from "react";
import "./styles.css";
import {
  IDENTITY,
  PROJECTS,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  PIPELINE_STAGES,
  decisionById,
} from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Line: the lower page of the inspection hall, on the warm paper ground.
   Section 1 is a plain placeholder block, 100svh high, where the hall will
   sit; section 2 runs the five pipeline stages as one continuous line down
   the page; section 3 is the decision with two real buttons; section 4 is
   work, career and contact; section 5 is the "In a hurry?" panel area. */

const [FIRST] = IDENTITY.name.split(" ");
const DECISION = decisionById("d-12");

/* The hall placeholder copy. The hall pictures arrive in a later job. */
const HALL_NAME = "Inspection Hall";
const HALL_LINE =
  "A real inspection hall in morning daylight: warm white walls, pale concrete, green painted steel, black rubber belt.";

/* The steps note: the sequence is an illustration. */
const STEPS_NOTE = "The sequence is an illustration.";

/* The decision outcome. Each button changes the text below it. */
const DECISION_OUTCOME: Record<string, string> = {
  stopped: "Nothing is reviewed yet.",
  approved: "A person has reviewed it.",
  sentBack: "The draft waits for a person to review it.",
};

/* The standing rule of the human review step, from PIPELINE_STAGES. */
const REVIEW_RULE = PIPELINE_STAGES[3].text;

/* The figure row of the work block: the toxic combinations count is 20+. */
const FIGURES = [STATS.awsToxicCombinations, STATS.awsDetectionScope];

type DecisionState = "stopped" | "approved" | "sentBack";

export default function LineHero() {
  const [decision, setDecision] = useState<DecisionState>("stopped");

  return (
    <div className="ln-root">
      <SkipLink targetId="line-main" />
      <header className="ln-bar">
        <a href="#line-main" className="ln-mark">
          {FIRST}
        </a>
        <nav className="ln-links" aria-label="Sections">
          <a href="#line-hall">Hall</a>
          <a href="#line-steps">Steps</a>
          <a href="#line-decision">Decision</a>
          <a href="#line-work">Work</a>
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
        {/* Section 1: the hall placeholder, 100svh high. */}
        <section id="line-hall" className="ln-hall" aria-labelledby="line-hall-h">
          <h1 id="line-hall-h">{HALL_NAME}</h1>
          <p className="ln-hall__line">{HALL_LINE}</p>
        </section>

        {/* Section 2: the five steps as one continuous line down the page. */}
        <section id="line-steps" className="ln-steps" aria-labelledby="line-steps-h">
          <div className="ln-sec-head">
            <h2 id="line-steps-h">The steps</h2>
            <p>{STEPS_NOTE}</p>
          </div>
          <ol className="ln-steps__rail">
            {PIPELINE_STAGES.map((s) => (
              <li key={s.id} className="ln-step">
                <p className="ln-step__plate">{s.plate}</p>
                <h3 className="ln-step__title">{s.title}</h3>
                <p className="ln-step__text">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 3: the decision, with two real buttons. */}
        <section id="line-decision" className="ln-decision" aria-labelledby="line-decision-h">
          <div className="ln-sec-head">
            <h2 id="line-decision-h">The decision</h2>
          </div>
          <p className="ln-decision__state">The line has stopped.</p>
          <div className="ln-decision__btns">
            <button
              type="button"
              className="ln-btn ln-btn--main"
              onClick={() => setDecision("approved")}
            >
              Approve
            </button>
            <button
              type="button"
              className="ln-btn"
              onClick={() => setDecision("sentBack")}
            >
              Send back
            </button>
          </div>
          <p className="ln-decision__outcome" aria-live="polite">
            {DECISION_OUTCOME[decision]}
          </p>
          <blockquote className="ln-decision__rule">
            <p>{REVIEW_RULE}</p>
          </blockquote>
          <div className="ln-decision__record">
            <h3>{DECISION.title}</h3>
            <p>{DECISION.problem}</p>
            <dl className="ln-decision__cols">
              <div>
                <dt>I chose</dt>
                <dd>{DECISION.decided}</dd>
              </div>
              <div>
                <dt>I turned down</dt>
                <dd>{DECISION.rejected}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Section 4: work, career and contact. */}
        <section id="line-work" className="ln-work" aria-labelledby="line-work-h">
          <div className="ln-sec-head">
            <h2 id="line-work-h">Work, career and contact</h2>
          </div>
          <div className="ln-work__figures">
            {FIGURES.map((s) => (
              <div key={s.label} className="ln-work__fig">
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <h3 className="ln-block">Work</h3>
          <ol className="ln-work__list">
            {PROJECTS.map((p) => (
              <li key={p.id} className="ln-work__row">
                <div className="ln-work__row-body">
                  <h4>{p.name}</h4>
                  <p>{p.prose.medium}</p>
                </div>
                <div className="ln-work__row-meta">
                  <span>{STATUS_LABEL[p.status]}</span>
                  <span>{p.stack.join(", ")}</span>
                </div>
                {p.stat ? (
                  <div className="ln-work__row-fig">
                    <strong>{p.stat.value}</strong>
                    <span>{p.statLabel ?? p.stat.label}</span>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
          <h3 className="ln-block">Career</h3>
          <ol className="ln-work__roles">
            {CAREER.map((r) => (
              <li key={r.id} className="ln-role">
                <p className="ln-role__period">{period(r.period)}</p>
                <div>
                  <h4>{r.title}</h4>
                  <p className="ln-role__org">{r.org}</p>
                  <p>{r.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <h3 className="ln-block">Contact</h3>
          <ul className="ln-work__contacts">
            {CONTACT.map((c) => (
              <li key={c.k}>
                <ContactLabel k={c.k} />
                <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {c.v}
                </a>
              </li>
            ))}
          </ul>
          <p className="ln-work__avail">{AVAILABILITY}</p>
          <CtaRow />
          <CopyEmail />
        </section>

        {/* Section 5: the "In a hurry?" panel area. */}
        <section id="line-hurry" className="ln-hurry" aria-labelledby="line-hurry-h">
          <div className="ln-sec-head">
            <h2 id="line-hurry-h">In a hurry?</h2>
          </div>
          <AskAI id="line-ask" />
          <p className="ln-colophon">
            {IDENTITY.name}, {CONTENT_REVISION.label}
          </p>
        </section>
        <SrSummary />
      </main>
    </div>
  );
}
