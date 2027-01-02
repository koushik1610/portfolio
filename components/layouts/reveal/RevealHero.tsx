import "./styles.css";
import { useLayoutEffect, useRef, useState } from "react";
import { IDENTITY, EMAIL_HREF, PORTRAITS, PROJECTS, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { startReveal } from "./motion";

/* Reveal: the full-bleed photograph with the name set between the background
   and the person. At the end of the hero the photograph closes into a tall
   frame on the right that sticks beside the statement, the bio and the two
   figures, moves with the scroll, then scrolls away into the pale sheet. The
   same photograph returns to close the page at Write to me.
   Reference: Telha Clarke (the frame that grows, quiet type); studied, not
   copied. This file is the page; motion.ts is the scroll stage. */

const DECISION = decisionById("d-03");
const PROOF = STATS.awsDetectionScope;
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST, LAST] = IDENTITY.name.split(" ");
const PHOTO = { ...PORTRAITS.photo, src: "/reveal/hero-photo.webp", width: 1448, height: 2172 };
const SUBJECT = { src: "/reveal/hero-subject.webp", width: 1448, height: 2172 };
/* Headings end without a period; the same sentence keeps its period where
   other themes run it as prose. */
const STATEMENT = IDENTITY.method.replace(/\.$/, "");

export default function RevealHero() {
  const root = useRef<HTMLDivElement>(null);
  /* The media switch: the same photograph in colour or in black and white,
     in the hero, the pinned frame and the closing frame. */
  const [mono, setMono] = useState(false);
  useLayoutEffect(() => (root.current ? startReveal(root.current) : undefined), []);

  return (
    <div className="rv-root" ref={root} data-grade={mono ? "mono" : undefined}>
      <SkipLink targetId="reveal-main" />
      <header className="rv-bar">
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
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("reveal-main")}>
        <div className="rv-pinwrap" data-rv="wrap">
          {/* The pin and the frame inside it. Sticky, not a GSAP pin: a pin
              moves the hero in the DOM, which drops the focus that "Next
              theme" puts on the h1. Both photo planes sit in one clipped
              frame, so they stay in register. */}
          <div className="rv-pin" data-rv="pin">
            <div className="rv-frame" data-rv="frame">
              <div className="rv-plane rv-plane--back">
                <div className="rv-plane__in">
                  <div className="rv-plate" data-rv="plate">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img src={PHOTO.src} alt={PHOTO.alt} width={PHOTO.width} height={PHOTO.height} fetchPriority="high" decoding="async" />
                  </div>
                </div>
              </div>
              <h1 className="rv-name" data-rv="name">
                <span className="rv-line rv-line--first">{FIRST}</span>{" "}
                <span className="rv-line rv-line--last">{LAST}</span>
              </h1>
              <div className="rv-plane rv-plane--front" aria-hidden="true">
                <div className="rv-plane__in">
                  <div className="rv-plate" data-rv="subject">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img src={SUBJECT.src} alt="" width={SUBJECT.width} height={SUBJECT.height} fetchPriority="high" decoding="async" />
                  </div>
                  <div className="rv-veil" data-rv="veil" />
                </div>
              </div>
              <div className="rv-hud" data-rv="hud">
                <div className="rv-hud__lead">
                  <p className="rv-lede">{IDENTITY.lede}</p>
                  <button type="button" className="rv-grade" aria-pressed={mono} onClick={() => setMono((m) => !m)}>Black and white</button>
                </div>
                <p className="rv-proof">
                  <span className="rv-proof__fig">{PROOF.value} {PROOF.label}</span>
                  <span>{PROOF.context}</span>
                </p>
              </div>
            </div>
            {/* Invisible box over the closed frame's exact seat: the script
                reads its rectangle for the clip and the camera. */}
            <div className="rv-target" aria-hidden="true" data-rv="target"><div /></div>
          </div>

          {/* The black ground beside the pinned frame: statement, bio, figures.
              Three steps of 60svh pass the middle of the screen in turn. */}
          <section className="rv-own" data-rv="own" aria-labelledby="rv-own-h">
            <div className="rv-step" data-rv="step">
              <h2 id="rv-own-h" className="rv-statement">{STATEMENT}</h2>
            </div>
            <div className="rv-step" data-rv="step">
              <p className="rv-bio">{IDENTITY.bio.medium}</p>
            </div>
            <div className="rv-step" data-rv="step">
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
        </div>

        <div className="rv-sheet">
          <section id="rv-work" className="rv-work" aria-labelledby="rv-work-h">
            <h2 id="rv-work-h">The work</h2>
            <ol className="rv-index">
              {PROJECTS.map((p) => (
                <li key={p.id} className="rv-item">
                  <div className="rv-item__shot" data-rv="shot">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img src={`/reveal/work/${p.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  </div>
                  <h3 data-rv="heading">{p.name}</h3>
                  <p className="rv-item__text">{p.prose.medium}</p>
                  <p className="rv-item__status">{STATUS_LABEL[p.status]}</p>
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
          <div className="rv-contact__text">
            <div className="rv-contact__lead">
              <h2 id="rv-contact-h">Write to me</h2>
              <p className="rv-contact__note">{AVAILABILITY}.</p>
              <CtaRow />
            </div>
            <div className="rv-contact__links">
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
          </div>
          {/* The portrait returns to close the page, opening upward as the
              section arrives. Decorative: the same man is the h1 above. */}
          <div className="rv-close" data-rv="close" aria-hidden="true">
            <div className="rv-close__plate" data-rv="closeplate">
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
              <img src={PHOTO.src} alt="" width={PHOTO.width} height={PHOTO.height} loading="lazy" decoding="async" />
            </div>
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
