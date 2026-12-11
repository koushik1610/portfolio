"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { PORTRAITS } from "@/lib/profile";
import { CROWD, ROUNDS, ROWS, here, turned, type Bot } from "./crowd";
import { Robot } from "./Robot";

/* The hero: he stands in a crowd of robots that all have their backs to him. The
   visitor gives them the hint he gave them, and they turn round. */

const ROW_CLASS = ["ng-row--back", "ng-row--mid", "ng-row--front"] as const;

function Row({ row, round }: { row: Bot["row"]; round: number }) {
  return (
    <div className={`ng-row ${ROW_CLASS[row]}`} style={{ "--size": ROWS[row].size, "--lift": ROWS[row].lift } as CSSProperties}>
      {CROWD.filter((b) => b.row === row).map((b) => (
        <div key={b.id} className="ng-bot" data-here={here(b, round)} data-turned={turned(b, round)} style={{ left: `${b.x}%`, "--wait": b.wait } as CSSProperties}>
          <Robot shape={b.shape} look={b.x < 50 ? 1 : -1} deaf={b.turnsIn === 3} />
        </div>
      ))}
    </div>
  );
}

export function Room({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  const now = ROUNDS[round];
  return (
    <div className="ng-stage" data-round={round}>
      <div className="ng-wash" aria-hidden="true" />
      <div className="ng-top container">
        <div className="ng-say">{children}</div>
        <div className="ng-score">
          <p className="ng-count num" role="status"><b>{now.turned} of {now.total}</b> {now.says}</p>
          <button type="button" className="ng-hint" onClick={() => setRound((r) => (r + 1) % ROUNDS.length)}>{now.next}</button>
        </div>
      </div>
      <div className="ng-crowd">
        <div className="ng-half" aria-hidden="true"><Row row={0} round={round} /><Row row={1} round={round} /></div>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img className="ng-me" src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} fetchPriority="high" />
        <div className="ng-half" aria-hidden="true"><Row row={2} round={round} /></div>
      </div>
    </div>
  );
}
