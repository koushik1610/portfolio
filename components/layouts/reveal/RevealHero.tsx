import "./styles.css";
import { useLayoutEffect, useRef, useState } from "react";
import { IDENTITY, EMAIL_HREF, PORTRAITS, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { NextThemeButton, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { startReveal } from "./motion";

/* Reveal: the name builds letter by letter on a black screen, then a slit
   opens into the full-bleed photograph, with the name set between the
   background and the person. On scroll the planes part at different speeds.
   References: Telha Clarke (the frame that grows, quiet type) and CoMinVi
   (the name built letter by letter); studied, not copied.
   This file is the page; motion.ts is the sequence. */

const DECISION = decisionById("d-03");
const BASELINE = projectById("baseline");
const PROOF = STATS.awsDetectionScope;
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST, LAST] = IDENTITY.name.split(" ");
/* PORTRAITS.photo, graded once with ffmpeg and upscaled 2x with fine grain
   (see docs/asset-sources.md section 7). The subject is the same graded
   pixels under the profile-cutout mask, so the two planes register exactly.
   The project pictures under /reveal/work are the shared set in two tones. */
const PHOTO = { ...PORTRAITS.photo, src: "/reveal/hero-photo.webp", width: 1448, height: 2172 };
const SUBJECT = { src: "/reveal/hero-subject.webp", width: 1448, height: 2172 };
/* Headings end without a period; the same sentence keeps its period where
   other themes run it as prose. */
const STATEMENT = IDENTITY.method.replace(/\.$/, "");

export default function RevealHero() {
  const root = useRef<HTMLDivElement>(null);
  /* The media switch: the same photograph in colour or in black and white.
     Both planes take the same grade, so they stay in register. */
  const [mono, setMono] = useState(false);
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
          <a className="rv-bar__email" href={EMAIL_HREF}>Email me</a>
          <a className="sc-askjump" href="#rv-ask">Ask an AI</a>
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("reveal-main")}>
        {/* The stage gives the hero one extra screen of scroll on wide screens
            with a mouse, where the hero sticks while the planes part. Sticky,
            not a GSAP pin: a pin moves the hero in the DOM, which drops the
            focus that "Next theme" puts on the h1. */}
        <div className="rv-stage" data-rv="stage">
        <section className="rv-hero" data-rv="hero" data-grade={mono ? "mono" : undefined}>
          {/* Three planes, back to front: the photograph, the name, and the
              person cut from the same photograph. Each plane moves at its own
              speed, so the name sits inside the picture rather than on it. */}
          <div className="rv-plane rv-plane--back" data-rv="frame">
            <div className="rv-plane__in" data-rv="frame-in">
              <div className="rv-plate" data-rv="plate">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img src={PHOTO.src} alt={PHOTO.alt} width={PHOTO.width} height={PHOTO.height} fetchPriority="high" decoding="async" data-rv="photo" />
              </div>
            </div>
          </div>
          <h1 className="rv-name" data-rv="name">
            <span className="rv-line rv-line--first" data-rv="line">{FIRST}</span>{" "}
            <span className="rv-line rv-line--last" data-rv="line">{LAST}</span>
          </h1>
          <div className="rv-plane rv-plane--front" data-rv="frame" aria-hidden="true">
            <div className="rv-plane__in" data-rv="frame-in">
              <div className="rv-plate" data-rv="subject">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img src={SUBJECT.src} alt="" width={SUBJECT.width} height={SUBJECT.height} fetchPriority="high" decoding="async" data-rv="photo" />
              </div>
              <div className="rv-veil" />
            </div>
          </div>
          <div className="rv-hud" data-rv="hud">
            {/* The entrance moves this wrapper, not the switch: the switch has its
                own CSS transition on transform, and GSAP misreads a transform
                that is in transition. */}
            <div className="rv-hud__lead" data-rv="say">
              <p className="rv-lede">{IDENTITY.lede}</p>
              <button type="button" className="rv-grade" aria-pressed={mono} onClick={() => setMono((m) => !m)}>Black and white</button>
            </div>
            <p className="rv-proof" data-rv="say">
              <span className="rv-proof__fig">{PROOF.value} {PROOF.label}</span>
              <span>{PROOF.context}</span>
            </p>
          </div>
        </section>
        </div>

        <div className="rv-sheet">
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
                  <p className="rv-item__status">{STATUS_LABEL[p.status]}{p.caveat ? `: ${p.caveat}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="rv-own" aria-labelledby="rv-own-h">
            <h2 id="rv-own-h" className="rv-statement">{STATEMENT}</h2>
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
        <div className="rv-footer__line"><p>{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
