"use client";

import { useEffect, useRef } from "react";
import { EMAIL_HREF, PORTRAITS } from "@/lib/profile";
import "./LostPage.css";

/** What a wrong address shows: a dark room, and a lamp on the pointer. He is in
 *  the light to begin with, so nothing depends on finding him. */
export function LostPage() {
  const room = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      room.current?.style.setProperty("--x", `${e.clientX}px`);
      room.current?.style.setProperty("--y", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", move); };
  }, []);
  return (
    <main className="lost">
      <div className="lost__room" ref={room}>
        <span aria-hidden="true">404</span>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
        <img src={PORTRAITS.cutout.src} alt={PORTRAITS.cutout.alt} width={PORTRAITS.cutout.width} height={PORTRAITS.cutout.height} />
      </div>
      <div className="lost__say">
        <h1>I found nothing</h1>
        <p>When a scan finds nothing, I ask if it is clean or broken. This one is broken: there is no page at this address.</p>
      </div>
      <nav aria-label="Ways out">
        {/* A full load, so the theme script in <head> runs for the new address. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
        <a href="/">Go to the home page</a>
        <a href="/resume/">Read my résumé</a>
        <a href="/experiments/">See my experiments</a>
        <a href={EMAIL_HREF}>Email me</a>
      </nav>
    </main>
  );
}
