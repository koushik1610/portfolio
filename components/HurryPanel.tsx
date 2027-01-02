"use client";

import "./HurryPanel.css";
import { useId, useRef } from "react";
import { CAREER, EMAIL, EMAIL_HREF, HURRY, IDENTITY, PROJECTS, type Role } from "@/lib/profile";
import { STATUS_LABEL, period } from "@/components/layouts/_shared/format";

/* "In a hurry?": a text control in each theme's top bar that opens one panel
   with the short version. A native modal dialog, so Escape, the focus trap and
   the inert page behind it come from the browser. The idea only is from Kayzee
   XP (no licence); no code or design is copied. */

const TOP = PROJECTS.slice(0, 3);
const NOW = CAREER.filter((r) => r.current);
const BEFORE = CAREER.filter((r) => !r.current);

function Roles({ heading, roles }: { heading: string; roles: ReadonlyArray<Role> }) {
  return (
    <div>
      <h3 className="hu-h">{heading}</h3>
      <ul className="hu-list">
        {roles.map((r) => (
          <li key={r.id}>
            <strong>{r.org}</strong>
            <span>{r.title}</span>
            <span className="hu-muted">{period(r.period)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HurryPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  const open = () => {
    const root = document.documentElement;
    const width = root.clientWidth;
    dialog.current?.showModal();
    /* The stylesheet locks the page, which drops an always-visible scrollbar.
       Hold its width open so nothing shifts sideways. Measured, because WebKit
       claims scrollbar-gutter and does not apply it. */
    root.style.paddingRight = `${root.clientWidth - width}px`;
  };

  const onClose = () => {
    document.documentElement.style.paddingRight = "";
    opener.current?.focus();
  };

  return (
    <>
      <button ref={opener} type="button" className="hu-open" aria-haspopup="dialog" onClick={open}>
        {HURRY.control}
      </button>
      {/* Safari does not focus a clicked button, so the browser has nothing to
          return focus to: onClose puts it back. */}
      <dialog ref={dialog} className="hu-panel" aria-labelledby={titleId} data-lenis-prevent onClose={onClose}>
        <div className="hu-head">
          <h2 id={titleId} className="hu-title">{IDENTITY.name}</h2>
          <form method="dialog">
            <button type="submit" className="hu-close">{HURRY.close}</button>
          </form>
        </div>
        <p className="hu-summary">{IDENTITY.intro}</p>
        <p className="hu-links">
          <a href="/resume/">{HURRY.resume}</a>
          {/* The break point sits after the @, so a narrow phone never splits "com". */}
          <a href={EMAIL_HREF}><span>{EMAIL.slice(0, EMAIL.indexOf("@") + 1)}<wbr />{EMAIL.slice(EMAIL.indexOf("@") + 1)}</span></a>
        </p>
        <h3 className="hu-h">{HURRY.projects}</h3>
        <ul className="hu-list">
          {TOP.map((p) => (
            <li key={p.id}>
              <strong>{p.name}</strong>
              <span>{p.prose.medium}</span>
              {p.status === "shipped" ? null : <span className="hu-muted">{STATUS_LABEL[p.status]}</span>}
            </li>
          ))}
        </ul>
        <div className="hu-cols">
          <Roles heading={HURRY.now} roles={NOW} />
          <Roles heading={HURRY.before} roles={BEFORE} />
        </div>
      </dialog>
    </>
  );
}
