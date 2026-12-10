/* The owner's name as the last thing on the page, one letter at a time so a
   theme can stretch each as it scrolls in (CSS only). Decoration: the name is
   already the h1, so it is hidden from assistive technology. */
import type { CSSProperties } from "react";

export function BigName({ name, className }: { name: string; className: string }) {
  return (
    <div className={className} aria-hidden="true">
      {[...name].map((l, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{l}</span>)}
    </div>
  );
}
