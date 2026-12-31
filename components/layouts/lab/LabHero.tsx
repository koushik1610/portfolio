import "./styles.css";
import { useRef, useState } from "react";
import { Vault } from "@lucasmarkes/hairline/react";
import { IDENTITY, EMAIL_HREF, PROJECTS, PROJECT_WHY, CAREER, CONTACT, AVAILABILITY, CONTENT_REVISION, decisionById, projectById } from "@/lib/profile";
import { STATS } from "@/lib/stats";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { SkipLink, skipTarget, CtaRow, SrSummary } from "@/components/layouts/_shared/ThemePrimitives";
import { HurryPanel } from "@/components/HurryPanel";
import { NextThemeButton, ExperimentsLink, AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { useSpecimen } from "./useSpecimen";

/* Lab: a dark research index. A specimen of particles opens behind the name and
   carries the whole page: scrolling flies into it, its points leave to draw each
   study's picture beside the study's text, and they gather again above the
   contact. The scroll position is the only input. Reference: MotionSites' AXON (free design), studied
   from its public preview; no code, prompt text or assets taken.
   This file is the page; travel.ts turns a scroll position into a state,
   specimen.ts draws it, and useSpecimen.ts joins the two. */

const DECISION = decisionById("d-05");
const BASELINE = projectById("baseline");
const FIGURES = [STATS.awsDetectionScope, STATS.signatures];
/* Headings end without a period; the same sentence keeps its period where
   other themes run it as prose. */
const STATEMENT = IDENTITY.method.replace(/\.$/, "");

/* The areas a study is filed under. This is the theme's index, not a claim:
   each tag restates what the project's own entry in lib/profile.ts says it
   touches. */
const AREAS = { cloud: "Cloud", identity: "Identity", agents: "AI agents" } as const;
type Area = keyof typeof AREAS;
const FILED: Record<string, ReadonlyArray<Area>> = {
  baseline: ["cloud"],
  "security-mcp": ["agents", "cloud"],
  "review-assistant": ["agents"],
  "agent-controls": ["agents", "identity", "cloud"],
  "toxic-combinations": ["cloud", "identity"],
  "iam-review": ["identity", "cloud"],
  "attack-research-pipeline": ["cloud"],
};
const STUDIES = PROJECTS.map((p) => ({ ...p, areas: FILED[p.id] ?? [], why: PROJECT_WHY[p.id] }));
const FILTERS: ReadonlyArray<{ key: Area | "all"; label: string; n: number }> = [
  { key: "all", label: "All", n: STUDIES.length },
  ...(Object.keys(AREAS) as Area[]).map((k) => ({ key: k, label: AREAS[k], n: STUDIES.filter((s) => s.areas.includes(k)).length })),
];

export default function LabHero() {
  const root = useRef<HTMLDivElement>(null);
  useSpecimen(root);
  const [area, setArea] = useState<Area | "all">("all");
  const shown = STUDIES.filter((s) => area === "all" || s.areas.includes(area));

  return (
    <div className="lb-root" ref={root}>
      <SkipLink targetId="lab-main" />
      <div className="lb-specimen" aria-hidden="true"><canvas data-lb-canvas /></div>
      <header className="lb-bar">
        <a className="lb-mark" href="#lab-main">KK<span className="visually-hidden"> {IDENTITY.name}</span></a>
        <nav className="lb-links" aria-label="Sections">
          <a href="#lb-studies">Studies</a>
          <a href="#lb-decision">Decision</a>
          <a href="#lb-career">Career</a>
          <a href="#lb-contact">Contact</a>
        </nav>
        <div className="lb-bar__end">
          <a className="lb-contact-link" href={EMAIL_HREF}>Email me</a>
          <a className="lb-contact-link lb-contact-link--resume" href="/resume/">Résumé</a>
          <a className="sc-askjump" href="#lb-ask">Ask an AI</a>
          <ExperimentsLink />
          <HurryPanel />
          <NextThemeButton />
        </div>
      </header>

      <main {...skipTarget("lab-main")}>
        <section className="lb-hero" data-lb-hero aria-labelledby="lb-name">
          <div className="lb-hero__copy">
            <h1 id="lb-name" className="lb-name">{IDENTITY.name}</h1>
            <dl className="lb-notes lb-notes--lede">
              <div><dt>now</dt><dd>{IDENTITY.lede}</dd></div>
            </dl>
          </div>
          <dl className="lb-notes lb-notes--hero">
            <div><dt>scope</dt><dd>{FIGURES[0].value} {FIGURES[0].label}, {FIGURES[1].value} {FIGURES[1].label}</dd></div>
          </dl>
        </section>

        <section className="lb-own" aria-labelledby="lb-own-h">
          <h2 id="lb-own-h" className="lb-statement">{STATEMENT}</h2>
          {/* The baseline's figure: a line vault from Hairline (MIT). Decoration only. */}
          <Vault className="lb-vault" intensity={0.35} aria-hidden="true" />
          <div className="lb-own__base" data-lb-base>
            <h3>{BASELINE.name}</h3>
            <p>{BASELINE.prose.medium}</p>
            <dl className="lb-figures">
              {FIGURES.map((s) => (
                <div key={s.label}>
                  <dt><span className="lb-figures__n">{s.value}</span> {s.label}</dt>
                  <dd>{s.context}</dd>
                </div>
              ))}
            </dl>
            <dl className="lb-notes lb-notes--own">
              <div><dt>rule</dt><dd>{IDENTITY.hook}</dd></div>
              <div><dt>open to</dt><dd>{AVAILABILITY.replace(/^Open to /, "")}</dd></div>
            </dl>
          </div>
        </section>

        <section id="lb-studies" className="lb-studies" aria-labelledby="lb-studies-h">
          <div className="lb-rail">
            <h2 id="lb-studies-h">Studies</h2>
            <p className="lb-rail__note">Each one is filed by area. Pick an area to narrow the index.</p>
            <div className="lb-tags" role="group" aria-label="Filter studies by area">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" className="lb-tag" aria-pressed={area === f.key} onClick={() => setArea(f.key)}>
                  {f.label} <span className="lb-tag__n">{f.n}</span>
                </button>
              ))}
            </div>
            <p className="lb-rail__count" aria-live="polite">Showing {shown.length} of {STUDIES.length}</p>
          </div>
          <ol className="lb-index" data-all={area === "all" ? "" : undefined}>
            {STUDIES.map((s) => {
              const on = area === "all" || s.areas.includes(area);
              return (
                <li key={s.id} className="lb-study" hidden={!on}>
                  <div className="lb-study__plate">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
                    <img data-lb-picture src={`/lab/work/${s.id}.webp`} alt="" width={960} height={600} loading="lazy" decoding="async" />
                  </div>
                  <div className="lb-study__text">
                    <h3>{s.name}</h3>
                    <p className="lb-study__why"><strong>{s.why.wrong}</strong> {s.why.mattered}</p>
                    <dl className="lb-notes lb-notes--study">
                      <div><dt>area</dt><dd>{s.areas.map((a) => AREAS[a]).join(", ")}</dd></div>
                      <div><dt>status</dt><dd>{STATUS_LABEL[s.status]}</dd></div>
                      {s.stat ? <div><dt>figure</dt><dd>{s.stat.value} {s.statLabel ?? s.stat.label}</dd></div> : null}
                      {s.caveat ? <div><dt>caveat</dt><dd>{s.caveat}</dd></div> : null}
                    </dl>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section id="lb-decision" className="lb-decision" aria-labelledby="lb-decision-h">
          <div className="lb-decision__lead">
            <h2 id="lb-decision-h">{DECISION.title}</h2>
            {DECISION.quote ? <p className="lb-quote">&ldquo;{DECISION.quote.text}&rdquo;</p> : null}
          </div>
          <div className="lb-decision__body">
            <dl className="lb-notes lb-notes--record">
              <div><dt>problem</dt><dd>{DECISION.problem}</dd></div>
              <div><dt>decided</dt><dd>{DECISION.decided}</dd></div>
              <div><dt>rejected</dt><dd>{DECISION.rejected}</dd></div>
            </dl>
            <details className="lb-more">
              <summary>Why the other way was tempting, and what this cost</summary>
              <dl className="lb-notes lb-notes--record">
                {DECISION.whyTempting ? <div><dt>tempting</dt><dd>{DECISION.whyTempting}</dd></div> : null}
                {DECISION.cost ? <div><dt>cost</dt><dd>{DECISION.cost}</dd></div> : null}
                {DECISION.limitation ? <div><dt>limit</dt><dd>{DECISION.limitation}</dd></div> : null}
              </dl>
            </details>
          </div>
        </section>

        <section id="lb-career" className="lb-career" aria-labelledby="lb-career-h">
          <h2 id="lb-career-h">Where I have worked</h2>
          <ol className="lb-roles">
            {CAREER.map((r) => (
              <li key={r.id}>
                <p className="lb-roles__when">{period(r.period)}</p>
                <h3>{r.title}</h3>
                <p className="lb-roles__org">{r.org}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Empty on purpose: the specimen comes back together here. */}
        <div className="lb-gather" data-lb-gather aria-hidden="true" />

        <section id="lb-contact" className="lb-contact" aria-labelledby="lb-contact-h">
          <div className="lb-contact__lead">
            <h2 id="lb-contact-h">Write to me</h2>
            <p>{AVAILABILITY}.</p>
            <CtaRow />
          </div>
          <div>
            <ul className="lb-contact__list">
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
            <AskAI id="lb-ask" />
          </div>
        </section>
        <SrSummary />
      </main>

      <footer className="lb-footer">
        <div className="lb-footer__line"><p className="lb-footer__name">{IDENTITY.name}</p><p>{CONTENT_REVISION.label}</p></div>
      </footer>
    </div>
  );
}
