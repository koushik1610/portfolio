/* The marbled ground canvas. The WebGL program, the scroll-driven draw and the
   fallback rules live in useMarbleScroll.ts; this is just the canvas it paints
   into. Without WebGL2 the canvas stays hidden and the gradient behind it
   (styles.css) stands in. */

export function Marble({ className }: { className: string }) {
  return <canvas data-mb-canvas className={className} aria-hidden="true" />;
}
