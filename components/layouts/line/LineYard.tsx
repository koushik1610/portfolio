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

/* The page below the hall: the same belt, seen from above. A belt and the
   parcels on it are one surface, so they always move by the same distance.
   Every position is a function of the scroll position. Nothing runs on a timer,
   and scrolling back gives the same picture. */

const DECISION = decisionById("d-12");

/* The belt runs this much faster than the page, so a parcel meets its text at
   the centre of the screen. */
const BELT_LEAD = 0.35;
/* The belt picture is 720 by 3456 and repeats along its length. */
const BELT_RATIO = 3456 / 720;

/* How far each parcel was turned on the belt, so its paper label lies square
   on the box. */
const PARCEL_TURN = [-3, 7, -2, -5, 3, -9, 2];

/* Three files become one: where each small box starts on the belt, and where it
   lies in the crate. Distances are in belt widths. */
const MERGE = [
  { parcel: 5, start: -0.45, x: 0.19, y: -0.27 },
  { parcel: 1, start: -1.15, x: -0.18, y: -0.24 },
  { parcel: 3, start: -1.85, x: 0.02, y: 0.27 },
];
const MERGE_DROP = 0.55;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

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

function Parcel({ n, className }: { n: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={`/line/yard/parcel-${n}.webp`}
      srcSet={`/line/yard/parcel-${n}-s.webp 560w, /line/yard/parcel-${n}.webp 1320w`}
      sizes="(max-width: 767px) 190px, 690px"
      width={1320}
      height={1320}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

export function LineYard({ enhanced }: { enhanced: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!enhanced || !root) return;
    const one = (s: string) => root.querySelector<HTMLElement>(s)!;
    const work = one(".ln-work");
    const lane = one(".ln-work__window");
    const laneBelt = one(".ln-work__surface");
    const jobs = Array.from(root.querySelectorAll<HTMLElement>(".ln-job")).map((row) => ({
      row,
      parcel: row.querySelector<HTMLElement>(".ln-job__parcel")!,
    }));
    const merge = one(".ln-merge");
    const mergeLane = one(".ln-merge__lane");
    const mergeBelt = one(".ln-merge__surface");
    const mergeBoxes = Array.from(root.querySelectorAll<HTMLElement>(".ln-merge__box"));
    const last = one(".ln-last");
    const lastBelt = one(".ln-last__surface");
    const lastBox = one(".ln-last__box");
    let raf = 0;

    const wrap = (n: number, size: number) => ((n % size) + size) % size;

    const apply = () => {
      raf = 0;
      const vh = window.innerHeight;
      const near = (r: DOMRect) => r.bottom > -vh && r.top < 2 * vh;

      const workRect = work.getBoundingClientRect();
      if (near(workRect)) {
        const rows = jobs.map((j) => j.row.getBoundingClientRect());
        const windowTop = lane.getBoundingClientRect().top;
        const tile = lane.clientWidth * BELT_RATIO;
        /* A point of the belt is on screen at 1.35 x its page position. The
           window itself is pinned, so its own position is taken off. */
        const belt = workRect.top * (1 + BELT_LEAD) - windowTop;
        laneBelt.style.transform = `translate3d(0, ${(wrap(belt, tile) - tile).toFixed(2)}px, 0)`;
        rows.forEach((r, i) => {
          const shift = (r.top + r.height / 2 - vh / 2) * BELT_LEAD;
          jobs[i].parcel.style.transform = `translate3d(-50%, calc(-50% + ${shift.toFixed(2)}px), 0)`;
        });
      }

      const mergeRect = merge.getBoundingClientRect();
      if (near(mergeRect)) {
        const w = mergeLane.clientHeight;
        const end = mergeLane.clientWidth;
        const centre = mergeRect.top + mergeRect.height / 2;
        const t = clamp01((vh * 0.98 - centre) / (vh * 0.62));
        /* The last box has to run the whole belt and then drop. */
        const run = end - MERGE[MERGE.length - 1].start * w + MERGE_DROP * w;
        const moved = t * run;
        const tile = w * BELT_RATIO;
        mergeBelt.style.transform = `translate3d(${(wrap(moved, tile) - tile).toFixed(2)}px, 0, 0)`;
        mergeBoxes.forEach((box, i) => {
          const m = MERGE[i];
          const x = m.start * w + moved;
          const edge = end - 0.16 * w;
          const d = clamp01((x - edge) / (MERGE_DROP * w));
          const crate = end + 0.42 * w;
          const left = x < edge ? x : edge + (crate + m.x * w - edge) * d;
          const top = m.y * w * d;
          box.style.transform = `translate3d(calc(-50% + ${left.toFixed(2)}px), calc(-50% + ${top.toFixed(2)}px), 0) scale(${(1 - 0.24 * d).toFixed(4)})`;
        });
      }

      const lastRect = last.getBoundingClientRect();
      if (near(lastRect)) {
        const w = last.clientHeight;
        const pageLeft = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
        /* At the end of the page the last box stands at two thirds. */
        const x = last.clientWidth * 0.66 - pageLeft * 0.9;
        const tile = w * BELT_RATIO;
        lastBelt.style.transform = `translate3d(${(wrap(x, tile) - tile).toFixed(2)}px, 0, 0)`;
        lastBox.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), -50%, 0)`;
      }
    };

    const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    apply();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [enhanced]);

  return (
    <div className="ln-yard" ref={rootRef}>
      <section id="line-work" className="ln-work" aria-labelledby="line-work-h">
        <div className="ln-work__lane" aria-hidden="true">
          <div className="ln-work__window"><div className="ln-work__surface" /></div>
        </div>
        <div className="ln-work__head"><h2 id="line-work-h">Work</h2></div>
        <ol className="ln-work__list">
          {PROJECTS.map((p, i) => (
            <li key={p.id} className="ln-job">
              <div className="ln-job__parcel" aria-hidden="true">
                <Parcel n={i} />
                <span className={`ln-label${p.stat ? "" : " ln-label--name"}`} style={{ "--ln-turn": `${PARCEL_TURN[i]}deg` } as CSSProperties}>
                  {p.stat ? p.stat.value : p.shortName}
                </span>
              </div>
              <div className="ln-job__text">
                <h3>{p.name}</h3>
                {p.stat ? <p className="ln-job__stat"><strong>{p.stat.value}</strong> {p.statLabel ?? p.stat.label}</p> : null}
                <p>{p.prose.medium}</p>
                {p.caveat ? <p className="ln-job__caveat">{p.caveat}</p> : null}
                <p className="ln-job__meta"><span>{STATUS_LABEL[p.status]}</span><span>{p.stack.join(", ")}</span></p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="line-decision" className="ln-decision" aria-labelledby="line-decision-h">
        <div className="ln-inner ln-decision__top">
          <h2 id="line-decision-h">One decision</h2>
          <div>
            <h3>{DECISION.title}</h3>
            <p>{DECISION.problem}</p>
          </div>
        </div>
        <div className="ln-merge" aria-hidden="true">
          <div className="ln-merge__lane"><div className="ln-merge__surface ln-belt-across" /></div>
          <Parcel n={4} className="ln-merge__crate" />
          {MERGE.map((m) => <div key={m.parcel} className="ln-merge__box"><Parcel n={m.parcel} /></div>)}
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
        <div className="ln-last" aria-hidden="true">
          <div className="ln-last__surface ln-belt-across" />
          <div className="ln-last__box"><Parcel n={6} /></div>
        </div>
        <p className="ln-inner ln-colophon">{IDENTITY.name}, {CONTENT_REVISION.label}</p>
      </section>
    </div>
  );
}
