import "./styles.css";
import { useRef } from "react";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { Marble } from "./Marble";
import { useMarbleScroll } from "./useMarbleScroll";

/* Marble: a sheet of marbled colour sweeps in from the top right of a white
   page. Its comb moves only with the scroll position, one main vein leaves the
   sheet and runs down the open right side of the page past the project rows,
   the decision, the career and the contact, and each row settles into place as
   it reaches the middle of the screen. On phones the vein stays in the edge
   gutter and bends in the gaps between rows. The scroll position is the only
   input (vein.ts, useMarbleScroll.ts); reduced motion and no WebGL2 keep the
   still ground. */

const PROOF = [STATS.signatures, STATS.awsDetectionScope, STATS.agentControls, STATS.securityReviews];
const DECISION = decisionById("d-05");

const VEIN_STOPS = [
  ["0", "mb-vein__s3"],
  ["0.24", "mb-vein__s1"],
  ["0.48", "mb-vein__s4"],
  ["0.72", "mb-vein__s2"],
  ["0.9", "mb-vein__s5"],
  ["1", "mb-vein__s3"],
] as const;

function VeinPaint({ id }: { id: string }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000" data-mb-vein-grad>
      {VEIN_STOPS.map(([offset, className]) => (
        <stop key={offset} offset={offset} className={className} />
      ))}
    </linearGradient>
  );
}

export default function MarbleHero() {
  const root = useRef<HTMLDivElement>(null);
  useMarbleScroll(root);
  return (
    <div className="mb-root" ref={root}>
      <SkipLink targetId="marble-main" />
      <div className="mb-vein" aria-hidden="true">
        <svg className="mb-vein__base" data-mb-vein-base preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <VeinPaint id="mb-vein-paint" />
          </defs>
          <path className="mb-vein__halo" data-mb-vein-path stroke="url(#mb-vein-paint)" d="" />
          <path className="mb-vein__core" data-mb-vein-path stroke="url(#mb-vein-paint)" d="" />
          <path className="mb-vein__light" data-mb-vein-path d="" />
        </svg>
        <svg className="mb-vein__pulse" data-mb-vein-pulse preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <VeinPaint id="mb-vein-paint-pulse" />
          </defs>
          <g data-mb-vein-shift>
            <path className="mb-vein__halo" data-mb-vein-path stroke="url(#mb-vein-paint-pulse)" d="" />
            <path className="mb-vein__core" data-mb-vein-path stroke="url(#mb-vein-paint-pulse)" d="" />
            <path className="mb-vein__light" data-mb-vein-path d="" />
          </g>
        </svg>
      </div>
      <div className="mb-first">
        <div className="mb-ground" aria-hidden="true">
          <Marble className="mb-canvas" />
        </div>

        <header className="mb-bar">
          <a className="mb-mark" href="#marble-main">
            {IDENTITY.name}
          </a>
          <nav className="mb-links" aria-label="Sections">
            <a href="#mb-work">Work</a>
            <a href="#mb-career">Career</a>
            <a href="#mb-contact">Contact</a>
          </nav>
          <div className="mb-bar__end">
            <a className="sc-askjump" href="#mb-ask">
              Ask an AI
            </a>
            <ExperimentsLink />
            <HurryPanel />
            <NextThemeButton />
          </div>
        </header>

        <main {...skipTarget("marble-main")} className="mb-main">
          <section className="mb-hero" aria-labelledby="mb-name">
            <h1 id="mb-name" className="mb-name">
              {IDENTITY.name}
            </h1>
            <p className="mb-lede">{IDENTITY.lede}</p>
            <CtaRow />
          </section>

          <ul className="mb-proof" aria-label="Figures">
            {PROOF.map((s) => (
              <li key={s.label}>
                <span className="mb-proof__value">{s.value}</span>
                <span className="mb-proof__label">{s.label}</span>
              </li>
            ))}
          </ul>
        </main>
      </div>

      <div className="mb-rest">
        <section id="mb-work" className="mb-section" aria-labelledby="mb-work-h">
          <div className="mb-head">
            <h2 id="mb-work-h">{IDENTITY.hook}</h2>
            <p>{IDENTITY.method}</p>
          </div>
          <ul className="mb-work">
            {PROJECTS.map((p) => (
              <li key={p.id} className="mb-tile" data-mb-settle>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, sizes are fixed */}
                <img src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" />
                <div className="mb-tile__body">
                  <h3>{p.name}</h3>
                  <p>{p.prose.medium}</p>
                  {p.stat ? (
                    <p className="mb-tile__figure">
                      <span>{p.stat.value}</span> {p.statLabel ?? p.stat.label}
                    </p>
                  ) : null}
                  <p className="mb-tile__meta">
                    {STATUS_LABEL[p.status]}. {p.stack.join(", ")}.
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-section" aria-labelledby="mb-decision-h">
          <div className="mb-head">
            <h2 id="mb-decision-h">{DECISION.title}</h2>
          </div>
          <dl className="mb-record">
            <div data-mb-settle>
              <dt>The problem</dt>
              <dd>{DECISION.problem}</dd>
            </div>
            <div data-mb-settle>
              <dt>I chose</dt>
              <dd>{DECISION.decided}</dd>
            </div>
            <div data-mb-settle>
              <dt>I turned down</dt>
              <dd>{DECISION.rejected}</dd>
            </div>
          </dl>
        </section>

        <section id="mb-career" className="mb-section" aria-labelledby="mb-career-h">
          <div className="mb-head">
            <h2 id="mb-career-h">Career</h2>
          </div>
          <ol className="mb-roles">
            {CAREER.map((role) => (
              <li key={role.id} className="mb-role" data-mb-settle>
                <p className="mb-role__period">{period(role.period)}</p>
                <div>
                  <h3>{role.title}</h3>
                  <p className="mb-role__org">{role.org}</p>
                  <p>{role.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="mb-contact" className="mb-section mb-contact" aria-labelledby="mb-contact-h" data-mb-settle>
          <h2 id="mb-contact-h">{AVAILABILITY}</h2>
          <CtaRow />
          <ul className="mb-contacts">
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
          <AskAI id="mb-ask" />
          <p className="mb-colophon">
            {IDENTITY.name}. {CONTENT_REVISION.label}
          </p>
        </section>
        <SrSummary />
      </div>
    </div>
  );
}
