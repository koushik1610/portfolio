import type { ComponentType } from "react";
import type { ThemeSlug } from "@/lib/themes";

type ThemeModule = { default: ComponentType };

/* One dynamic import per theme, so each theme is its own chunk. A Record, not a
   switch: a slug added to THEME_SLUGS without a component here is a compile
   error. */
const IMPORTS: Record<ThemeSlug, () => Promise<ThemeModule>> = {
  orb: () => import("./layouts/orb/OrbHero"),
  reveal: () => import("./layouts/reveal/RevealHero"),
  lab: () => import("./layouts/lab/LabHero"),
  hours: () => import("./layouts/hours/HoursHero"),
  card: () => import("./layouts/card/CardHero"),
  horizon: () => import("./layouts/horizon/HorizonHero"),
  marble: () => import("./layouts/marble/MarbleHero"),
  datum: () => import("./layouts/datum/DatumHero"),
  studio: () => import("./layouts/studio/StudioHero"),
  threshold: () => import("./layouts/threshold/ThresholdHero"),
  line: () => import("./layouts/line/LineHero"),
};

/* Next adds a theme's stylesheet once and never asks for it again. The import
   succeeds even when the stylesheet fails, and the only sign is a rejection that
   React leaves unhandled. Keep the failed links here, so the next load of the
   theme asks for them again instead of showing a page with no styles. */
const failedStyles = new Set<HTMLLinkElement>();

/* Shared, because a click focuses the button first: the focus starts the retry
   and the click must wait for the same one. */
let retry: Promise<unknown> = Promise.resolve();

const onRejection = (e: PromiseRejectionEvent) => {
  const link = e.reason instanceof Event ? e.reason.target : null;
  if (!(link instanceof HTMLLinkElement)) return;
  failedStyles.add(link);
  e.preventDefault();
};

function retryStyle(link: HTMLLinkElement): Promise<void> {
  failedStyles.delete(link);
  return new Promise((resolve, reject) => {
    const fresh = link.cloneNode() as HTMLLinkElement;
    fresh.onload = () => resolve();
    fresh.onerror = () => {
      failedStyles.add(fresh);
      reject(new Error(`Stylesheet did not load: ${fresh.href}`));
    };
    link.after(fresh);
  });
}

/** Loads a theme's chunk. Hero.tsx renders from this and the Next theme button
 *  preloads with it, so both share one download. */
export async function loadTheme(slug: ThemeSlug): Promise<ThemeModule> {
  if (failedStyles.size) retry = Promise.all([...failedStyles].map(retryStyle));
  await retry;
  return IMPORTS[slug]();
}

/** Loads a theme's chunk before it is needed. A failure is dropped here, because
 *  the click loads the theme again and Hero.tsx handles a chunk that is gone. */
export function preloadTheme(slug: ThemeSlug): void {
  /* The same function each time, so the listener is added once. */
  window.addEventListener("unhandledrejection", onRejection);
  loadTheme(slug).catch(() => {});
}
