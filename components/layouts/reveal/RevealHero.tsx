import "./styles.css";
import { useLayoutEffect, useRef } from "react";
import { IDENTITY, PORTRAITS, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { BigName } from "@/components/layouts/_shared/BigName";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { startReveal } from "./motion";

/* Reveal: the name builds letter by letter on a black screen, then a small
   frame opens into the graded photograph. References: Telha Clarke (the frame
   and the quiet type) and CoMinVi (the box that grows); studied, not copied.
   This file is the page; motion.ts is the sequence. */

const DECISION = decisionById("d-03");
const BASELINE = projectById("baseline");
const PROOF = STATS.awsDetectionScope;
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST] = IDENTITY.name.split(" ");
/* The graded copy of PORTRAITS.photo: same pixels and size, colour set once at
   build time with ffmpeg (see docs/asset-sources.md section 7). The project
   pictures under /reveal/work are the shared set in two tones, made the same way. */
const PHOTO = { ...PORTRAITS.photo, src: "/reveal/portrait-graded.webp" };

export default function RevealHero() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (root.current ? startReveal(root.current) : undefined), []);

  return (
    <div className="rv-root" ref={root}>
      <SkipLink targetId="reveal-main" />
      <header className="rv-bar" data-rv="bar">
        <a className="rv-mark" href="#reveal-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
        <nav className="rv-links" aria-label="Sections">
          <a href="#rv-work">Work</a>
          <a href="#rv-decision">Decision</a>
          <a href="#rv-career">Career</a>
          <a href="#rv-contact">Contact</a>
        </nav>
        <div className="rv-bar__end">
          <a className="sc-askjump" href="#rv-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("reveal-main")}>
        <section className="rv-hero" data-rv="hero">
          <h1 className="rv-name" data-rv="name">{IDENTITY.name}</h1>
          <div className="rv-frame" data-rv="lift">
            <div className="rv-frame__clip" data-rv="frame">
              <div className="rv-frame__in" data-rv="frame-in">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img src={PHOTO.src} alt={PHOTO.alt} width={PHOTO.width} height={PHOTO.height} fetchPriority="high" decoding="async" data-rv="photo" />
              </div>
            </div>
          </div>
          <div className="rv-say" data-rv="say">
            <p className="rv-lede">{IDENTITY.lede}</p>
            <CtaRow />
          </div>
          <p className="rv-proof" data-rv="say">
            <span className="rv-proof__fig">{PROOF.value} {PROOF.label}</span>
            <span>{PROOF.context}</span>
          </p>
        </section>

        <div className="rv-sheet">
          <section className="rv-own" aria-labelledby="rv-own-h">
            <h2 id="rv-own-h" className="rv-statement">{IDENTITY.method}</h2>
            <div className="rv-own__base">
              <h3>{BASELINE.name}</h3>
              <p>{BASELINE.prose.medium}</p>
              <dl className="rv-figures">
                {FIGURES.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd><span className="rv-figures__n">{s.value}</span> {s.context}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="rv-work" className="rv-work" aria-labelledby="rv-work-h">
            <h2 id="rv-work-h">The work</h2>
            <ol className="rv-index">
              {PROJECTS.map((p) => (
                <li key={p.id} className="rv-item">
                  <div className="rv-item__shot">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img src={`/reveal/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  </div>
                  <h3>{p.name}</h3>
                  <p className="rv-item__why"><strong>{PROJECT_WHY[p.id].wrong}</strong> {PROJECT_WHY[p.id].mattered}</p>
                  <p className="rv-item__status">{STATUS_LABEL[p.status]}{p.caveat ? `. ${p.caveat}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="rv-decision" className="rv-decision" aria-labelledby="rv-decision-h">
            <h2 id="rv-decision-h">{DECISION.title}</h2>
            <dl className="rv-choice">
              <div><dt>The problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>What I did</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>What I turned down</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="rv-more">
              <summary>Why that was tempting, and what mine cost</summary>
              <dl className="rv-choice">
                {DECISION.whyTempting ? <div><dt>Why it was tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>Cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>Limitation</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </section>

          <section id="rv-career" className="rv-career" aria-labelledby="rv-career-h">
            <h2 id="rv-career-h">Where I have worked</h2>
            <ol className="rv-roles">
              {CAREER.map((r) => (
                <li key={r.id}>
                  <p className="rv-roles__when">{period(r.period)}</p>
                  <h3>{r.title}</h3>
                  <p>{r.org}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section id="rv-contact" className="rv-contact" aria-labelledby="rv-contact-h">
          <div className="rv-contact__lead">
            <h2 id="rv-contact-h">Write to me</h2>
            <p className="rv-contact__note">{AVAILABILITY}.</p>
            <CtaRow />
          </div>
          <div>
            <ul className="rv-links-list">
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
            <AskAI id="rv-ask" />
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="rv-footer">
        <BigName name={FIRST} className="rv-big" />
        <div className="rv-footer__line"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
