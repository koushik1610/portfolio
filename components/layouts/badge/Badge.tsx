"use client";

import { useState } from "react";
import { IDENTITY, PORTRAITS, PROJECTS, CAREER, CONTACT, AVAILABILITY } from "@/lib/profile";
import { ContactLabel } from "@/components/icons/SiteIcon";
import { useLanyard } from "./useLanyard";

/* The badge on its lanyard: the one interactive object on the page, and the only
   file in the theme that holds state. The swing is a damped pendulum written by
   hand: the physics in ./physics.ts, the DOM wiring in ./useLanyard.ts. React state
   here holds only the flip. */

/* The Access list: the projects whose status is "shipped", so the list on the card
   can be checked against the work section below it. */
export const ACCESS = PROJECTS.filter((p) => p.status === "shipped");
const ORG = CAREER[0].org;

/* A break before the @ only, so an address never splits mid-word. */
export const breakAt = (v: string) => v.split("@").map((part, i) => (i ? <span key={i}><wbr />@{part}</span> : part));

export default function Badge() {
  const { rigRef, pendRef, badgeRef, svgRef, pathRef, clipRef, barRef, still } = useLanyard();
  const [turned, setTurned] = useState(false);
  /* Nothing is announced until the first turn. */
  const [announced, setAnnounced] = useState(false);

  return (
    <div className="bd-rig" ref={rigRef}>
      <svg className="bd-strap" ref={svgRef} aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <path ref={pathRef} d="" />
      </svg>
      <div className="bd-pend" ref={pendRef}>
        <div
          className={turned ? "bd-badge is-turned" : "bd-badge"}
          ref={badgeRef}
          tabIndex={0}
          role="group"
          aria-label={turned ? "ID badge, contact side" : "ID badge"}
          aria-describedby={still ? undefined : "bd-hint"}
        >
          <span className="bd-clip" ref={clipRef} aria-hidden="true">
            <span className="bd-clip__bar" ref={barRef} />
            <span className="bd-clip__body" />
            <span className="bd-clip__jaw" />
          </span>
          <div className="bd-card">
            <div className="bd-face bd-face--front">
              <div className="bd-photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized */}
                <img src={PORTRAITS.photo.src} alt={PORTRAITS.photo.alt} width={PORTRAITS.photo.width} height={PORTRAITS.photo.height} draggable={false} />
              </div>
              <p className="bd-badge__name">{IDENTITY.name}</p>
              <p className="bd-badge__title">{IDENTITY.title}</p>
              <p className="bd-badge__org">{ORG}</p>
              <div className="bd-access">
                <p className="bd-badge__label" id="bd-access-label">Access</p>
                <ul aria-labelledby="bd-access-label">
                  {ACCESS.map((p) => (
                    <li key={p.id}>{p.shortName ?? p.name}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="bd-face bd-face--back">
              <p className="bd-badge__label">If found, write to</p>
              <ul className="bd-back__links">
                {CONTACT.map((c) => (
                  <li key={c.k}>
                    <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      <ContactLabel k={c.k} />
                      <span className="bd-back__v">
                        {breakAt(c.v)}
                      </span>
                      {c.ext ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="bd-back__note">{AVAILABILITY}.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="bd-rig__controls">
        <button type="button" className="bd-turn" aria-pressed={turned} onClick={() => { setAnnounced(true); setTurned((t) => !t); }}>
          Turn the badge
        </button>
        <p className="visually-hidden" role="status">{announced ? (turned ? "Badge turned to contact side" : "Badge turned to front") : ""}</p>
        <p className="bd-hint" id="bd-hint" hidden={still}>
          Drag it to swing it, or focus it and press the arrow keys
        </p>
      </div>
    </div>
  );
}
