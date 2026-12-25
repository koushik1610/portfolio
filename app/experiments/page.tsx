import type { Metadata } from "next";
import { EXPERIMENTS, CHECKED, type Note } from "@/lib/experiments";
import { EMAIL_HREF } from "@/lib/profile";
import { pageMeta } from "@/lib/meta";
import "./experiments.css";

export const metadata: Metadata = pageMeta({
  title: "AI experiments, Koushik Kotamraju",
  description: "Three AI builds with public code. What each one does, the evidence, where it falls short, and its speed and cost.",
  path: "/experiments/",
});

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

function Entry({ label, note, className }: { label: string; note: Note; className?: string }) {
  return (
    <div className={className ? `xp-row ${className}` : "xp-row"}>
      <dt>{label}</dt>
      <dd>
        <p>{note.text}</p>
        {note.sources ? (
          <ul className="xp-sources">
            {note.sources.map((s) => (
              <li key={s.href}>
                <a href={s.href} {...NEW_TAB}>{s.label}<span className="visually-hidden"> (opens in a new tab)</span></a>
              </li>
            ))}
          </ul>
        ) : null}
      </dd>
    </div>
  );
}

/* One plain page shared by every theme, like /resume/. The rotation script pins
   data-theme="experiments" here. Records live in lib/experiments.ts. */
export default function ExperimentsPage() {
  return (
    <div className="xp-root">
      <a href="#xp-main" className="th-skip">Skip to main content</a>
      <header className="xp-bar">
        {/* A full load, so the theme script in <head> runs for the home page. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
        <a href="/">Back to koushik.io</a>
        <nav aria-label="Contact" className="xp-bar__end">
          <a href="/resume/">Résumé</a>
          <a href={EMAIL_HREF}>Email me</a>
        </nav>
      </header>

      <main id="xp-main" tabIndex={-1} className="xp-main">
        <div className="xp-intro">
          <h1>AI experiments</h1>
          <p>Three things I have built with AI, all with public code. Each one lists what it does, what backs that up and where it falls short.</p>
          <p className="xp-checked">Checked against the linked sources on {CHECKED}.</p>
        </div>

        {EXPERIMENTS.map((x) => (
          <article key={x.id} className="xp-item" aria-labelledby={`xp-${x.id}`}>
            <div className="xp-item__head">
              <h2 id={`xp-${x.id}`}>{x.name}</h2>
              <a href={x.repo} {...NEW_TAB}>
                Source code<span className="visually-hidden"> for {x.name} (opens in a new tab)</span>
              </a>
            </div>
            <div className="xp-item__body">
              <p className="xp-does">{x.does}</p>
              <dl>
                <Entry label="Evidence" note={x.evidence} />
                <Entry label="Where it falls short" note={x.limit} className="xp-row--limit" />
                <Entry label="Speed" note={x.speed} />
                <Entry label="Cost" note={x.cost} />
              </dl>
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}
