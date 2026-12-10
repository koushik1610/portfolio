"use client";

import { useEffect, useRef } from "react";

/* The film behind the whole page. It fades in once it can play; reduced motion
   keeps the poster. */
export function Film() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { video.pause(); return; }
    let anim: Animation | undefined;
    const show = () => { anim = video.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: "ease-out" }); };
    if (video.readyState >= 3) show();
    else video.addEventListener("canplay", show, { once: true });
    video.play().catch(() => {});
    return () => { video.removeEventListener("canplay", show); anim?.cancel(); };
  }, []);

  return (
    <div className="ath-video-wrap" aria-hidden="true">
      <video ref={ref} className="ath-video" muted loop playsInline preload="metadata" poster="/videos/orb-poster.jpg" tabIndex={-1}>
        <source src="/videos/orb-hero.mp4" type="video/mp4" />
      </video>
      <div className="ath-video-overlay" />
    </div>
  );
}
