import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Sphere } from "./sphere";

/* The canvas behind the hero. three.js loads after the page has painted, so
   the name and the buttons never wait for it. Under reduced motion the
   specimen is drawn once and held still. If WebGL is missing, the canvas
   stays empty, the switch never shows and the page reads the same.
   The switch lets anyone hold the specimen still and start it again
   (WCAG 2.2.2). */
export function Specimen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sphere = useRef<Sphere | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(!still);
    /* three.js logs an error when it cannot get a context, so ask first. */
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    const count = window.innerWidth < 640 ? 60000 : 150000;
    import("./sphere")
      .then(({ mountSphere }) => {
        if (!live) return;
        sphere.current = mountSphere(el, { count, still, onReady: () => setReady(true) });
      })
      .catch(() => {});
    return () => {
      live = false;
      sphere.current?.dispose();
      sphere.current = null;
    };
  }, []);

  const toggle = () => {
    sphere.current?.setPlaying(!playing);
    setPlaying(!playing);
  };

  return (
    <>
      <div className="lb-specimen" aria-hidden="true">
        <canvas ref={canvas} className={ready ? "is-ready" : undefined} />
      </div>
      {ready ? (
        <div className="lb-motion lb-in" style={{ "--i": 3 } as CSSProperties}>
          <button type="button" onClick={toggle}>{playing ? "Pause motion" : "Play motion"}</button>
        </div>
      ) : null}
    </>
  );
}
