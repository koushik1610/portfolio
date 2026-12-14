import { useEffect, useRef, useState } from "react";

/* The canvas behind the hero. three.js loads after the page has painted, so
   the name and the buttons never wait for it. Under reduced motion the
   specimen is drawn once and held still. If WebGL is missing, the canvas
   stays empty and the page reads the same. */
export function Specimen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live = true;
    let dispose: (() => void) | undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.innerWidth < 640 ? 60000 : 150000;
    import("./sphere")
      .then(({ mountSphere }) => {
        if (!live) return;
        dispose = mountSphere(el, { count, still, onReady: () => setReady(true) }).dispose;
      })
      .catch(() => {});
    return () => {
      live = false;
      dispose?.();
    };
  }, []);

  return (
    <div className="lb-specimen" aria-hidden="true">
      <canvas ref={canvas} className={ready ? "is-ready" : undefined} />
    </div>
  );
}
