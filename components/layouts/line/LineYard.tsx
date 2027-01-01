"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  IDENTITY,
  EMAIL,
  EMAIL_HREF,
  PROJECTS,
  CAREER,
  CONTACT,
  AVAILABILITY,
  CONTENT_REVISION,
  decisionById,
} from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";
import { CtaRow } from "@/components/layouts/_shared/ThemePrimitives";
import { AskAI, CopyEmail } from "@/components/SiteControls";
import { ContactLabel } from "@/components/icons/SiteIcon";

/* The page below the hall: Work, Decision, Career, and Contact. Every picture
   in Work sits in a fixed frame and shifts as a function of its place on the
   screen, with its text moving 24 px against it. Nothing runs on a timer, and
   scrolling back gives the same position. */

const DECISION = decisionById("d-12");

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* A role's row is as tall as the time it covers. */
function yearsIn(p: string): number {
  const [from, to] = p.split("–").map((s) => s.trim());
  const at = (s: string) => {
    const d = new Date(`1 ${s}`);
    return Number.isNaN(d.getTime()) ? null : d.getFullYear() + d.getMonth() / 12;
  };
  const a = at(from);
  const b = at(to);
  return a !== null && b !== null ? Math.round((b - a) * 10) / 10 : 0;
}

function workItemClass(index: number): string {
  if (index === 0) return "ln-job ln-job--lead";
  if (index === 1) return "ln-job ln-job--pair-a";
  if (index === 2) return "ln-job ln-job--pair-b ln-job--offset";
  if (index === 3) return "ln-job ln-job--split";
  if (index === 4) return "ln-job ln-job--pair-c ln-job--offset";
  if (index === 5) return "ln-job ln-job--pair-d";
  return "ln-job ln-job--tail";
}

export function LineYard({ enhanced }: { enhanced: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!enhanced || !root) return;

    const items = Array.from(root.querySelectorAll<HTMLElement>(".ln-job")).flatMap((job) => {
      const frame = job.querySelector<HTMLElement>(".ln-work__frame");
      const img = job.querySelector<HTMLImageElement>(".ln-work__img");
      const body = job.querySelector<HTMLElement>(".ln-work__body");
      if (!frame || !img || !body) return [];
      return [{ frame, img, body }];
    });

    if (items.length === 0) return;

    let raf = 0;
    const apply = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      for (const { frame, img, body } of items) {
        const r = frame.getBoundingClientRect();
        const center = r.top + r.height / 2;
        const t = clamp((center - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
        const imgShift = -t * r.height * 0.055;
        const textShift = t * 12;
        img.style.transform = `translate3d(0, ${imgShift.toFixed(2)}px, 0)`;
        body.style.transform = `translate3d(0, ${textShift.toFixed(2)}px, 0)`;
      }
    };

    const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (ro) ro.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    apply();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      for (const { img, body } of items) {
        img.style.transform = "";
        body.style.transform = "";
      }
    };
  }, [enhanced]);

  return (
    <div className="ln-yard" ref={rootRef}>
      <section id="line-work" className="ln-work" aria-labelledby="line-work-h">
        <div className="ln-inner">
          <div className="ln-work__head"><h2 id="line-work-h">Work</h2></div>
          <ol className="ln-work__list">
            {PROJECTS.map((p, i) => {
              const hasPicture = i < 6;
              return (
                <li key={p.id} className={workItemClass(i)}>
                  {hasPicture ? (
                    <div className="ln-work__frame">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="ln-work__img"
                        src={`/line/work/${p.id}.webp`}
                        width={2000}
                        height={1250}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ) : null}
                  <div className="ln-work__body">
                    <h3>{p.name}</h3>
                    <div className="ln-work__copy">
                      {p.stat ? <p className="ln-job__stat"><strong>{p.stat.value}</strong> {p.statLabel ?? p.stat.label}</p> : null}
                      <p>{p.prose.medium}</p>
                      {p.caveat ? <p className="ln-job__caveat">{p.caveat}</p> : null}
                      <p className="ln-job__meta"><span>{STATUS_LABEL[p.status]}</span><span>{p.stack.join(", ")}</span></p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="line-decision" className="ln-decision" aria-labelledby="line-decision-h">
        <div className="ln-inner ln-decision__top">
          <h2 id="line-decision-h">One decision</h2>
          <div>
            <h3>{DECISION.title}</h3>
            <p>{DECISION.problem}</p>
          </div>
        </div>
        <div className="ln-inner ln-decision__sides">
          <div className="ln-decision__no">
            <p className="ln-decision__k">I turned down</p>
            <p>{DECISION.rejected}</p>
          </div>
          <div className="ln-decision__yes">
            <p className="ln-decision__k">I chose</p>
            <p>{DECISION.decided}</p>
          </div>
        </div>
      </section>

      <section id="line-career" className="ln-career" aria-labelledby="line-career-h">
        <div className="ln-inner">
          <h2 id="line-career-h">Career</h2>
          <ol className="ln-career__list">
            {CAREER.map((r) => (
              <li key={r.id} className="ln-role" style={{ "--ln-years": yearsIn(r.period) } as CSSProperties}>
                <p className="ln-role__year" aria-hidden="true"><span>{r.period.match(/\d{4}/)?.[0]}</span></p>
                <div className="ln-role__text">
                  <h3>{r.title}</h3>
                  <p className="ln-role__org">{r.org}, {period(r.period)}</p>
                  <p>{r.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="line-contact" className="ln-contact" aria-labelledby="line-contact-h">
        <div className="ln-inner">
          <h2 id="line-contact-h">Contact</h2>
          <p className="ln-contact__email"><a href={EMAIL_HREF}>{EMAIL}</a></p>
          <div className="ln-contact__grid">
            <div className="ln-contact__act">
              <p className="ln-contact__avail">{AVAILABILITY}</p>
              <CtaRow />
              <CopyEmail />
            </div>
            <ul className="ln-contact__list">
              {CONTACT.filter((c) => c.k !== "Email").map((c) => (
                <li key={c.k}><ContactLabel k={c.k} /><a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c.v}</a></li>
              ))}
              <li><a href="/experiments/">Experiments</a></li>
            </ul>
            <AskAI id="line-ask" />
          </div>
        </div>
        <p className="ln-inner ln-colophon">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
      </section>
    </div>
  );
}
