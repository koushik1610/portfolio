"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PORTRAITS } from "@/lib/profile";
import { LINE, PINS, TRAVEL, UPPER, isOpen, isSet, settle, target } from "./pins";

/* The hero: a locked door with him behind the keyhole. Push four pins to the
   line and it opens. Each pin is a real range input, so the keyboard can pick
   it too. */

const SHUT = PINS.map(() => 0);
const ORDER = ["First", "Second", "Third", "Fourth"] as const;
/* The door is wider than the picture, so it fills a frame of any shape. */
const HOLE = "M300 132a132 132 0 0 0-58 251l-34 121h184l-34-121a132 132 0 0 0-58-251Z";
const DOOR = `M-600-200H1200V1000H-600Z${HOLE}`;

export function Door({ claim, proof }: { claim: string; proof: string }) {
  const [pushes, setPushes] = useState<readonly number[]>(SHUT);
  const again = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  const open = isOpen(pushes);

  /* The control just used goes away when the door moves, so focus moves on. */
  useEffect(() => {
    if (!moved.current) return;
    (open ? again : first).current?.focus({ preventScroll: true });
  }, [open]);

  const push = (i: number, v: number) => {
    moved.current = true;
    setPushes((p) => p.map((x, k) => (k === i ? settle(PINS[k], v) : x)));
  };

  return (
    <div className="lk-frame" data-open={open}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
      <img className="lk-me" src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
      {open ? (
        <div className="lk-inside">
          <p className="lk-claim">{claim}</p>
          <p>{proof}</p>
          <button ref={again} type="button" className="lk-button" onClick={() => { moved.current = true; setPushes(SHUT); }}>Lock it again</button>
        </div>
      ) : null}
      <div className="lk-door" inert={open}>
        <svg className="lk-steel" viewBox="0 0 600 800" aria-hidden="true" focusable="false">
          <path d={DOOR} fillRule="evenodd" />
          <path className="lk-rim" d={HOLE} />
        </svg>
        <fieldset className="lk-lock" style={{ "--line": LINE } as CSSProperties}>
          <legend>Push each pin to the line</legend>
          <div className="lk-chamber">
            {PINS.map((lower, i) => (
              <label key={lower} className="lk-slot" data-set={isSet(lower, pushes[i])} style={{ "--push": (pushes[i] / 100) * TRAVEL, "--lower": lower, "--tall": lower + UPPER } as CSSProperties}>
                <span className="visually-hidden">{ORDER[i]} pin</span>
                <i className="lk-pin" aria-hidden="true" />
                <input ref={i === 0 ? first : undefined} type="range" min={0} max={100} step={5} value={pushes[i]} aria-valuetext={isSet(lower, pushes[i]) ? "At the line" : pushes[i] < target(lower) ? "Too low" : "Too high"}
                  onChange={(e) => push(i, Number(e.target.value))} />
              </label>
            ))}
          </div>
          <button type="button" className="lk-skip" onClick={() => { moved.current = true; setPushes(PINS.map(target)); }}>Or let me pick it</button>
        </fieldset>
      </div>
      <p className="visually-hidden" role="status">{open ? "The door is open." : ""}</p>
    </div>
  );
}
