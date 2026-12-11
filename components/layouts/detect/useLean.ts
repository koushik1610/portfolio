import { useEffect, type RefObject } from "react";

/** He leans toward the pointer, and the boxes stay a beat behind him. */
export function useLean(man: RefObject<HTMLElement | null>, boxes: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
    let raf = 0, tx = 0, ty = 0;
    const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
    const tick = () => {
      a.x += (tx - a.x) * 0.16; a.y += (ty - a.y) * 0.16;
      b.x += (a.x - b.x) * 0.1; b.y += (a.y - b.y) * 0.1;
      if (man.current) man.current.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
      if (boxes.current) boxes.current.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`;
      raf = Math.abs(tx - b.x) + Math.abs(ty - b.y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (window.scrollY > window.innerHeight) return;
      tx = (e.clientX / window.innerWidth - 0.5) * 44;
      ty = Math.max(0, e.clientY / window.innerHeight - 0.3) * 16;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); };
  }, [man, boxes]);
}
