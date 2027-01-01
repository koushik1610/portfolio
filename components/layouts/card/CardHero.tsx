import "./styles.css";
import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import {
  IDENTITY,
  PORTRAITS,
  PROJECTS,
  PROJECT_WHY,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  decisionById,
  projectById,
} from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { BigName } from "@/components/layouts/_shared/BigName";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { useDeck } from "./useDeck";

/* Card: printed specimen cards on a warm-neutral archival surface.
   Front card is the owner portrait, condensed name, and one-line lede;
   project cards sit fanned behind it. The deck is pinned, and the scroll takes
   one card off it at each step. */

const DECISION = decisionById("d-11");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
const [FIRST] = IDENTITY.name.split(" ");
const CASES = PROJECTS.map((p) => ({ ...p, why: PROJECT_WHY[p.id] }));

type DeckItem =
  | { kind: "owner"; id: "owner" }
  | { kind: "project"; id: string; project: (typeof CASES)[number] };

const DECK_ITEMS: ReadonlyArray<DeckItem> = [
  { kind: "owner", id: "owner" },
  ...CASES.map((project) => ({ kind: "project" as const, id: project.id, project })),
];

export default function CardHero() {
  const trackRef = useRef<HTMLDivElement>(null);
  const total = DECK_ITEMS.length;
  const { front, go, reveal } = useDeck(trackRef, total);

  const onDeckKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(e.key === "ArrowRight" ? 1 : -1);
  };

  return (
    <div className="cd-root">
      <SkipLink targetId="card-main" />
      <header className="cd-bar">
        <a className="cd-mark" href="#card-main">
          {FIRST}
          <span className="visually-hidden"> Kotamraju, home</span>
        </a>
        <nav className="cd-links" aria-label="Sections">
          <a href="#cd-work">Work</a>
          <a href="#cd-decision">Decision</a>
          <a href="#cd-career">Career</a>
          <a href="#cd-contact">Contact</a>
        </nav>
        <div className="cd-bar__end">
          <a className="sc-askjump" href="#cd-ask">
            Ask an AI
          </a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("card-main")}>
        <div ref={trackRef} className="cd-track" style={{ "--cd-n": total } as CSSProperties}>
          <section className="cd-stage" data-cd="stage" aria-labelledby="cd-name">
            <div className="cd-deck-wrap" data-cd="wrap" onKeyDown={onDeckKeyDown}>
              <div
                className="cd-deck"
                role="region"
                aria-roledescription="card deck"
                aria-label="Profile and project cards. Use left and right arrow keys to cycle."
                >
                {DECK_ITEMS.map((item, idx) => {
                  if (item.kind === "owner") {
                    return (
                      <article
                        key={item.id}
                        className="cd-card"
                        data-cd="card"
                      >
                        <div className="cd-card__head">
                          <span className="cd-card__mark">Card 1 / {total}</span>
                          <span>{IDENTITY.employer}</span>
                        </div>
                        <div className="cd-card__media">
                          {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                          <img
                            src={PORTRAITS.photo.src}
                            width={PORTRAITS.photo.width}
                            height={PORTRAITS.photo.height}
                            alt={PORTRAITS.photo.alt}
                            fetchPriority="high"
                            decoding="async"
                            draggable={false}
                          />
                        </div>
                        <div className="cd-card__foot">
                          <h1 id="cd-name" className="cd-name">
                            {IDENTITY.name}
                          </h1>
                          <p className="cd-card__lede">{IDENTITY.lede}</p>
                        </div>
                      </article>
                    );
                  }

                  const p = item.project;
                  return (
                    <article
                      key={item.id}
                      className="cd-card"
                      data-cd="card"
                      onFocus={reveal(idx)}
                    >
                      <div className="cd-card__head">
                        <span className="cd-card__mark">
                          Card {idx + 1} / {total}
                        </span>
                        <span>{STATUS_LABEL[p.status]}</span>
                      </div>
                      <div className="cd-card__media">
                        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                        <img
                          src={`/work/${p.id}.webp`}
                          width={960}
                          height={600}
                          alt={p.shortName ?? p.name}
                          decoding="async"
                          draggable={false}
                        />
                      </div>
                      <div className="cd-card__foot">
                        <p className="cd-card__title">{p.name}</p>
                        <p className="cd-card__lede">{p.prose.short}</p>
                        <a
                          className="cd-card__link"
                          href={`#cd-work-${p.id}`}
                        >
                          Read case
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="cd-deck__controls">
                <button
                  type="button"
                  className="cd-deck__btn"
                  onClick={() => go(-1)}
                  aria-label="Previous card"
                >
                  Prev
                </button>
                <span className="cd-deck__count cd-num" aria-live="polite">
                  {front + 1} / {total}
                </span>
                <button
                  type="button"
                  className="cd-deck__btn"
                  onClick={() => go(1)}
                  aria-label="Next card"
                >
                  Next
                </button>
              </div>
            </div>

            <div className="cd-hero__side" data-cd="side" onFocus={reveal(0)}>
              <p className="cd-hero__statement">{IDENTITY.method}</p>
              <p className="cd-hero__proof">
                <span className="cd-num">{FIGURES[1].value}</span> {FIGURES[1].label} across{" "}
                <span className="cd-num">{FIGURES[0].value}</span> {FIGURES[0].label}.
              </p>
              <CtaRow />
            </div>
          </section>
        </div>

        <section className="cd-own" aria-labelledby="cd-own-h">
          <div className="cd-own__card">
            <h2 id="cd-own-h">AWS security baseline</h2>
            <p className="cd-own__copy">{BASELINE.prose.medium}</p>
            <dl className="cd-figures">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt>
                    <span className="cd-figures__n">{s.value}</span> {s.label}
                  </dt>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="cd-work" className="cd-work" aria-labelledby="cd-work-h">
          <div className="cd-work__head">
            <h2 id="cd-work-h">Work index</h2>
            <p>Seven systems from the deck, in order.</p>
          </div>
          <ol className="cd-index">
            {CASES.map((c) => (
              <li key={c.id} id={`cd-work-${c.id}`} className="cd-index__card">
                <div className="cd-index__meta">
                  <span className="cd-index__status">{STATUS_LABEL[c.status]}</span>
                  {c.stat ? (
                    <span className="cd-num">
                      {c.stat.value} {c.statLabel ?? c.stat.label}
                    </span>
                  ) : null}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                <img
                  className="cd-index__img"
                  src={`/work/${c.id}.webp`}
                  width={960}
                  height={600}
                  alt={c.shortName ?? c.name}
                  loading="lazy"
                  decoding="async"
                />
                <div className="cd-index__body">
                  <h3>{c.name}</h3>
                  <p className="cd-index__why">
                    <strong>{c.why.wrong}</strong> {c.why.mattered}
                  </p>
                </div>
                {c.caveat ? <p className="cd-index__foot">{c.caveat}</p> : <div />}
              </li>
            ))}
          </ol>
        </section>

        <section id="cd-decision" className="cd-decision" aria-labelledby="cd-decision-h">
          <div className="cd-decision__lead">
            <h2 id="cd-decision-h">{DECISION.title}</h2>
            {DECISION.quote ? <p className="cd-quote">&ldquo;{DECISION.quote.text}&rdquo;</p> : null}
          </div>
          <div>
            <dl className="cd-record">
              <div>
                <dt>The problem</dt>
                <dd>{DECISION.problem}</dd>
              </div>
              <div>
                <dt>I chose</dt>
                <dd>{DECISION.decided}</dd>
              </div>
              <div>
                <dt>I turned down</dt>
                <dd>{DECISION.rejected}</dd>
              </div>
            </dl>
            <details className="cd-more">
              <summary>Why the other way was tempting, and what this cost</summary>
              <dl className="cd-record">
                {DECISION.whyTempting ? (
                  <div>
                    <dt>Tempting</dt>
                    <dd>{DECISION.whyTempting}</dd>
                  </div>
                ) : null}
                {DECISION.cost ? (
                  <div>
                    <dt>Cost</dt>
                    <dd>{DECISION.cost}</dd>
                  </div>
                ) : null}
                {DECISION.limitation ? (
                  <div>
                    <dt>Limit</dt>
                    <dd>{DECISION.limitation}</dd>
                  </div>
                ) : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="cd-career" className="cd-career" aria-labelledby="cd-career-h">
          <h2 id="cd-career-h">Where I have worked</h2>
          <ol className="cd-roles">
            {CAREER.map((r) => (
              <li key={r.id}>
                <p className="cd-roles__when">{period(r.period)}</p>
                <h3>{r.title}</h3>
                <p className="cd-roles__org">{r.org}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="cd-contact" className="cd-contact" aria-labelledby="cd-contact-h">
          <div className="cd-contact__lead">
            <h2 id="cd-contact-h">Write to me</h2>
            <p>{AVAILABILITY}.</p>
            <CtaRow />
          </div>
          <div>
            <ul className="cd-contact__list">
              {CONTACT.map((c) => (
                <li key={c.k}>
                  <ContactLabel k={c.k} />
                  <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {c.v}
                    {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                  </a>
                  {c.k === "Email" ? <CopyEmail /> : null}
                </li>
              ))}
            </ul>
            <AskAI id="cd-ask" />
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="cd-footer">
        <BigName name={FIRST} className="cd-big" />
        <div className="cd-footer__line">
          <p>{IDENTITY.name}</p>
          <p>{CONTENT_REVISION.label}</p>
        </div>
      </footer>
    </div>
  );
}
