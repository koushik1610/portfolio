import type { Metadata } from "next";
import Link from "next/link";
import { basics, summary, jobs, skills, education, certs } from "@/lib/resume";
import { CONTACT } from "@/lib/profile";
import { pageMeta } from "@/lib/meta";
import PrintButton from "./PrintButton";
import "./resume.css";

/* The summary's first sentence is the page's own opening line, so the
   description cannot drift from what the sheet says. */
const OPENING = summary.split(". ")[0];

export const metadata: Metadata = pageMeta({
  title: `Résumé, ${basics.name}, ${basics.label}`,
  description: `Résumé of ${basics.name}, ${OPENING.charAt(0).toLowerCase()}${OPENING.slice(1)}. Experience, skills, certifications.`,
  path: "/resume/",
});

/* One neutral, print-first sheet shared by every theme. Content is generated
   from the Ascend master (lib/resume.ts); this file only lays it out. The
   rotation script pins data-theme="resume" on this route. */
export default function ResumePage() {
  return (
    <div className="rs-root">
      <a href="#rs-main" className="th-skip">Skip to main content</a>
      <header className="rs-bar container">
        <Link href="/" className="rs-back">Back to koushik.io</Link>
        <div className="rs-bar-actions">
          <PrintButton />
          <a href={CONTACT[0].href} className="th-btn th-btn--primary">Email me</a>
        </div>
      </header>

      <main id="rs-main" tabIndex={-1} className="rs-sheet container">
        <section className="rs-head" aria-labelledby="rs-name">
          <h1 id="rs-name">{basics.name}</h1>
          <p className="rs-label">{jobs[0].titles[0].title}, Yahoo</p>
          <ul className="rs-contact">
            {CONTACT.map((c) => (
              <li key={c.k}>
                <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.v}</a>
              </li>
            ))}
          </ul>
          <p className="rs-where">{basics.location.replace(" · ", ", ")}</p>
          <p className="rs-summary">{summary}</p>
        </section>

        <section aria-labelledby="rs-exp">
          <h2 id="rs-exp">Experience</h2>
          {jobs.map((job) => (
            <article key={job.company} className="rs-job">
              <h3>
                {job.company}
                {job.location ? <span className="rs-loc">, {job.location}</span> : null}
              </h3>
              {job.titles.map((t) => (
                <div key={t.title} className="rs-job-head">
                  <p className="rs-org">{t.title}</p>
                  <p className="rs-period">{t.period}</p>
                </div>
              ))}
              <ul className="rs-bullets">
                {job.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            </article>
          ))}
        </section>

        <div className="rs-two">
          <section aria-labelledby="rs-skills">
            <h2 id="rs-skills">Skills</h2>
            <ul className="rs-plain">
              {skills.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </section>
          <section aria-labelledby="rs-edu">
            <h2 id="rs-edu">Education</h2>
            <ul className="rs-plain">
              {education.map((e) => (
                <li key={e.degree}>{e.degree}, {e.school} <span className="rs-period">{e.period}</span></li>
              ))}
            </ul>
            <h2 id="rs-certs" className="rs-h2-follow">Certifications</h2>
            <ul className="rs-plain">
              {certs.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
