"use client";

import "./styles.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IDENTITY, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* Datum: the owner's name set on the real metrics of Geist (cap height 710,
   x-height 530, baseline 0, descender -150, per mille of the em). The four
   hairlines are placed from the measured baseline of the rendered name and the
   font's OS/2 and glyph bounds, so each touches the edge of its letters. Below,
   a sticky specification panel (from 1024px wide only) tracks a hairline-ruled
   index of the work; the decision is the one slab of proof red. */

const [FIRST, LAST] = IDENTITY.name.split(" ");
const DECISION = decisionById("exceptions");

const METRICS = [
  { key: "cap", label: "710" },
  { key: "x", label: "530" },
  { key: "base", label: "0" },
  { key: "desc", label: "-150" },
] as const;

/* The guide copies come from profile and stats fields that no other block on
   this page renders, so no sentence or heading appears twice on one screen. */
const SECTIONS = [
  { id: "work", label: "Work", title: projectById("baseline").shortName ?? "", text: STATS.awsDetectionScope.context },
  { id: "decision", label: "Decision", title: `${STATS.severityTiers.value} ${STATS.severityTiers.label}`, text: STATS.severityTiers.context },
  { id: "career", label: "Career", title: STATS.experience.value, text: STATS.experience.context },
  { id: "contact", label: "Contact", title: IDENTITY.shortTitle, text: IDENTITY.openTo },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/* Cap height and x-height are OS/2 sCapHeight and sxHeight from Geist-var.woff2;
   the descender is the lowest glyph bound of j at weight 400 (glyf yMin -150).
   The font's unitsPerEm is 1000. */
const CAP = 0.710;
const XHEIGHT = 0.530;
const DESCENDER = 0.150;

export default function DatumHero() {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<SectionId>("work");

  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;

    const measure = () => {
      const line = root.querySelector<HTMLElement>(".dt-line--last");
      const probe = line?.querySelector<HTMLElement>(".dt-probe");
      const word = line?.querySelector<HTMLElement>(".dt-word");
      if (!line || !probe || !word) return;
      const sr = root.getBoundingClientRect();
      const pr = probe.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(word).fontSize);
      /* Browsers snap the rendered baseline to the pixel grid. Rounding the
         measured baseline first makes every rule snap to the same grid as the
         glyph edges, so no line drifts a fraction of a pixel off its letter. */
      const stageTop = sr.top + window.scrollY;
      const base = Math.round(pr.bottom + window.scrollY);
      const place = (name: string, y: number) =>
        root.style.setProperty(name, `${y - stageTop}px`);
      place("--dt-cap", base - CAP * fs);
      place("--dt-x", base - XHEIGHT * fs);
      place("--dt-base", base);
      place("--dt-desc", base + DESCENDER * fs);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    window.addEventListener("resize", measure);
    if (document.fonts?.ready) document.fonts.ready.then(measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(`dt-${s.id}`)).filter(Boolean) as HTMLElement[];
    if (!els.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.section as SectionId | undefined;
          if (id) setActive(id);
        }
      },
      { rootMargin: "-24% 0px -58% 0px", threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0];

  return (
    <div className="dt-root">
      <SkipLink targetId="datum-main" />
      <header className="dt-bar">
        <a className="dt-mark" href="#datum-main">
          {IDENTITY.name}
        </a>
        <nav className="dt-links" aria-label="Sections">
          <a href="#dt-work">Work</a>
          <a href="#dt-decision">Decision</a>
          <a href="#dt-career">Career</a>
          <a href="#dt-contact">Contact</a>
        </nav>
        <div className="dt-bar__end">
          <a className="sc-askjump" href="#dt-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("datum-main")} className="dt-main">
        <section className="dt-hero" aria-labelledby="datum-name">
          <div className="dt-stage" ref={stage}>
            <h1 id="datum-name" className="dt-name">
              <span className="dt-line">
                <span className="dt-word">{FIRST}</span>
                <span className="dt-probe" aria-hidden="true" />
              </span>{" "}
              <span className="dt-line dt-line--last">
                <span className="dt-word">{LAST}</span>
                <span className="dt-probe" aria-hidden="true" />
              </span>
            </h1>
            <div className="dt-rules" aria-hidden="true">
              {METRICS.map((m) => (
                <span key={m.key} className="dt-rule" data-metric={m.key}>
                  <span className="dt-tag">{m.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="dt-intro">
            <p className="dt-lede">{IDENTITY.lede}</p>
            <div className="dt-intro__side">
              <p className="dt-method">{IDENTITY.method}</p>
              <CtaRow />
            </div>
          </div>
        </section>

        <div className="dt-index">
          <aside className="dt-panel" aria-label="Section guide">
            <div className="dt-panel__card" data-active={active}>
              <h2 className="dt-panel__title">{current.title}</h2>
              <p className="dt-panel__text">{current.text}</p>
            </div>
            <nav className="dt-panel__nav" aria-label="Page sections">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#dt-${s.id}`} aria-current={active === s.id ? "true" : undefined}>
                  {s.label}
                </a>
              ))}
            </nav>
            <p className="dt-panel__spec">
              Geist <span>cap 710</span> <span>x 530</span> <span>desc -150</span>
            </p>
          </aside>

          <div className="dt-ledger">
            <section id="dt-work" className="dt-sec" data-section="work" aria-labelledby="dt-work-h">
              <div className="dt-sec__head">
                <h2 id="dt-work-h">Work</h2>
                <p>{IDENTITY.bio.short}</p>
              </div>
              <ol className="dt-work">
                {PROJECTS.map((p) => (
                  <li key={p.id} className="dt-row">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, fixed size */}
                    <img className="dt-row__img" src={`/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" />
                    <div className="dt-row__body">
                      <h3>{p.name}</h3>
                      <p>{p.prose.medium}</p>
                      <p className="dt-row__meta">
                        {STATUS_LABEL[p.status]}. {p.stack.join(", ")}.
                      </p>
                    </div>
                    <p className="dt-row__fig">
                      {p.stat ? (
                        <>
                          <strong>{p.stat.value}</strong>
                          <span>{p.statLabel ?? p.stat.label}</span>
                        </>
                      ) : null}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section id="dt-decision" className="dt-sec dt-decision" data-section="decision" aria-labelledby="dt-decision-h">
              <div className="dt-decision__inner">
                <h2 id="dt-decision-h">{DECISION.title}</h2>
                <p className="dt-decision__problem">{DECISION.problem}</p>
                <div className="dt-decision__cols">
                  <div>
                    <h3>I chose</h3>
                    <p>{DECISION.decided}</p>
                  </div>
                  <div>
                    <h3>I turned down</h3>
                    <p>{DECISION.rejected}</p>
                  </div>
                  <div>
                    <h3>The cost</h3>
                    <p>{DECISION.cost}</p>
                  </div>
                </div>
              </div>
            </section>

            <section id="dt-career" className="dt-sec" data-section="career" aria-labelledby="dt-career-h">
              <div className="dt-sec__head">
                <h2 id="dt-career-h">Career</h2>
              </div>
              <ol className="dt-roles">
                {CAREER.map((role) => (
                  <li key={role.id} className="dt-role">
                    <p className="dt-role__period">{period(role.period)}</p>
                    <div>
                      <h3>{role.title}</h3>
                      <p className="dt-role__org">{role.org}</p>
                      <p>{role.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section id="dt-contact" className="dt-sec dt-contact" data-section="contact" aria-labelledby="dt-contact-h">
              <h2 id="dt-contact-h">{AVAILABILITY}</h2>
              <CtaRow />
              <ul className="dt-contacts">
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
              <AskAI id="dt-ask" />
              <p className="dt-colophon">
                {IDENTITY.name}. {CONTENT_REVISION.label}
              </p>
            </section>
          </div>
        </div>
        <SrSummary />
      </main>
    </div>
  );
}
