"use client";

import { useEffect, useRef, useState } from "react";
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

/* Line round 2: the hall opens with a full-screen picture, stations 1-4 are a
   sticky walk with 400ms crossfades (IntersectionObserver), station 5 follows
   the gate, and the gate stays as it was. */

const DECISION = decisionById("d-12");

const GATE_HEADLINE: Record<string, string> = {
  stopped: "The line has stopped.",
  moving: "The line moves.",
  sentBack: "Sent back. The line waits.",
};

type GateState = "stopped" | "moving" | "sentBack";

type Station = {
  id: string;
  file: string;
  name: string;
  title: string;
  text: string;
  alt: string;
};

const WALK_STATIONS: ReadonlyArray<Station> = [
  {
    id: "bulletins",
    file: "1-bulletins",
    name: PIPELINE_STAGES[0].plate,
    title: PIPELINE_STAGES[0].title,
    text: PIPELINE_STAGES[0].text,
    alt: "Parcels arrive at the start of a conveyor belt inside an industrial hall.",
  },
  {
    id: "triage",
    file: "2-triage",
    name: PIPELINE_STAGES[1].plate,
    title: PIPELINE_STAGES[1].title,
    text: PIPELINE_STAGES[1].text,
    alt: "Parcels move along the conveyor belt toward a sorting station.",
  },
  {
    id: "analysis",
    file: "3-analysis",
    name: PIPELINE_STAGES[2].plate,
    title: PIPELINE_STAGES[2].title,
    text: PIPELINE_STAGES[2].text,
    alt: "A labeled parcel sits at an analysis station on the conveyor belt.",
  },
  {
    id: "human-review",
    file: "4-human-review",
    name: PIPELINE_STAGES[3].plate,
    title: PIPELINE_STAGES[3].title,
    text: PIPELINE_STAGES[3].text,
    alt: "A yellow gate arm is down across a conveyor belt. A desk lamp lights a clipboard beside an empty stool.",
  },
];

const DRAFT_STATION: Station = {
  id: "draft-controls",
  file: "5-draft-controls",
  name: PIPELINE_STAGES[4].plate,
  title: PIPELINE_STAGES[4].title,
  text: PIPELINE_STAGES[4].text,
  alt: "A sealed crate leaves the conveyor belt at the end of the hall.",
};

function Picture({
  station,
  loading,
  fetchPriority,
  className,
}: {
  station: { file: string; alt: string };
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
}) {
  return (
    <picture className={className}>
      <source
        media="(max-width: 767px) and (orientation: portrait)"
        srcSet={`/line/${station.file}-phone.webp`}
        width={780}
        height={1688}
      />
      <img
        src={`/line/${station.file}-wide.webp`}
        width={1920}
        height={1200}
        alt={station.alt}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
      />
    </picture>
  );
}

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
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const seen = new Map<Element, number>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const idx = Number((e.target as HTMLElement).dataset.step);
          if (e.isIntersecting) seen.set(e.target, idx);
          else seen.delete(e.target);
        }
        if (seen.size > 0) {
          // pick the one whose center is closest to viewport middle
          const mid = window.innerHeight / 2;
          let best = active;
          let bestDist = Infinity;
          for (const [el, idx] of seen) {
            const r = (el as HTMLElement).getBoundingClientRect();
            const center = r.top + r.height / 2;
            const dist = Math.abs(center - mid);
            if (dist < bestDist) {
              bestDist = dist;
              best = idx;
            }
          }
          setActive(best);
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75], rootMargin: "-10% 0px -10% 0px" }
    );
    for (const el of stepRefs.current) if (el) obs.observe(el);
    return () => obs.disconnect();
  }, [enhanced, active]);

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
        {/* Section 1: the hall opening picture. */}
        <section id="line-hall" className="ln-hall">
          <Picture
            station={{ file: "open", alt: "A wide view inside an industrial hall with a conveyor belt running toward a yellow gate arm and a review desk." }}
            fetchPriority="high"
            className="ln-hall__pic"
          />
          <div className="ln-hall__copy">
            <div className="ln-inner">
              <h1>{IDENTITY.name}</h1>
              <p className="ln-hall__role">{IDENTITY.method}</p>
            </div>
          </div>
        </section>

        {/* Section 2: the walk, stations 1-4. */}
        <section id="line-belt" className={`ln-walk${enhanced ? " is-enhanced" : ""}`} aria-label="The belt">
          <div className="ln-walk__frame" aria-hidden="true">
            {WALK_STATIONS.map((s, i) => (
              <div key={s.id} className={`ln-walk__slide${active === i ? " is-active" : ""}`}>
                <Picture station={s} loading={i === 0 ? "eager" : "lazy"} />
              </div>
            ))}
          </div>
          <div className="ln-walk__steps">
            {WALK_STATIONS.map((s, i) => (
              <div
                key={s.id}
                className="ln-walk__step"
                data-step={i}
                ref={(el) => { stepRefs.current[i] = el; }}
              >
                <div className="ln-walk__step-media">
                  <Picture station={s} loading={i === 0 ? "eager" : "lazy"} />
                </div>
                <div className={`ln-walk__plate-wrap ${i % 2 === 0 ? "is-left" : "is-right"}`}>
                  <div className="ln-walk__plate">
                    {i === 0 ? <p className="ln-walk__note">The sequence is an illustration.</p> : null}
                    <p className="ln-walk__stage-name">{s.name}</p>
                    <p className="ln-walk__stage-title">{s.title}</p>
                    <p className="ln-walk__stage-text">{s.text}</p>
                  </div>
                </div>
              </div>
            ))}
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

        {/* Section 4: draft controls, always visible. */}
        <section id="line-draft" className="ln-draft">
          <div className="ln-draft__media">
            <Picture station={DRAFT_STATION} loading="lazy" />
          </div>
          <div className="ln-inner ln-draft__plate-wrap">
            <div className="ln-walk__plate ln-draft__plate">
              <p className="ln-walk__stage-name">{DRAFT_STATION.name}</p>
              <p className="ln-walk__stage-title">{DRAFT_STATION.title}</p>
              <p className="ln-walk__stage-text">{DRAFT_STATION.text}</p>
            </div>
          </div>
        </section>

        {/* Section 5: the work rows, one row per project across all 12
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

        {/* Section 6: one decision. */}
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

        {/* Section 7: the career, four columns on desktop. */}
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

        {/* Section 8: contact. */}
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
