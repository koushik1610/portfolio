import { THEME_SLUGS, isThemeSlug, type ThemeSlug } from "@/lib/themes";
import { daypartScript } from "@/lib/daypart";

/* ─────────────────────────────────────────────────────────────────────────────
   WHICH THEME A VISITOR SEES.

   1. A /theme/<slug>/ URL forces that theme. Shared links stay stable.
   2. Otherwise the theme stored for this visitor, if any.
   3. Otherwise the week's theme, which is then stored.

   Rule 3's store is the change from the 2026-08 rotation, made on the council's
   first-principles finding: a recruiter who returns to a link days later should
   find the page where they left it, with the Email and Résumé buttons where
   they were. The week still decides what a NEW visitor sees; "Next theme"
   is the only thing that changes it for a returning one.

   The same logic runs twice: as `resolveTheme()` in React, and as the inline
   <head> script from `rotationScript()`, which sets data-theme before first
   paint so a dark theme never flashes white. The script is generated from the
   constants below rather than written by hand, so the two cannot disagree.
───────────────────────────────────────────────────────────────────────────── */

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = "koushik_theme";

/* Routes with one neutral sheet of their own, outside the rotation. Each name
   is both the first path segment and the data-theme value. */
const PINNED = ["resume", "experiments"] as const;

function weekSlug(): ThemeSlug {
  return THEME_SLUGS[Math.floor(Date.now() / WEEK_MS) % THEME_SLUGS.length];
}

function readStored(): ThemeSlug | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v && isThemeSlug(v) ? v : null;
  } catch {
    return null;
  }
}

function store(slug: ThemeSlug): void {
  try {
    localStorage.setItem(STORAGE_KEY, slug);
  } catch {
    /* Private mode or blocked storage: the week's theme still renders. */
  }
}

function forcedSlug(): ThemeSlug | null {
  const m = window.location.pathname.match(/^\/theme\/([^/]+)/);
  return m && isThemeSlug(m[1]) ? m[1] : null;
}

export function pinnedTheme(pathname: string): string | null {
  const segment = pathname.split("/")[1];
  return (PINNED as ReadonlyArray<string>).includes(segment) ? segment : null;
}

export function resolveTheme(): ThemeSlug {
  if (typeof window === "undefined") return THEME_SLUGS[0];
  const forced = forcedSlug();
  if (forced) return forced;
  const stored = readStored();
  if (stored) return stored;
  const week = weekSlug();
  store(week);
  return week;
}

/* How long the swap waits for the next theme's <h1> (Hero.tsx fires
   "themeready" when it finds one). Matches the two seconds Hero.tsx looks
   for the heading. A late chunk ends in the instant swap. */
const READY_MS = 2000;

/* A second click during a swap starts a new transition, and the browser skips
   the first. Only the newest one may clear its class below. */
let active: { transition: ViewTransition; className: string } | null = null;

/** Runs `update` inside the page's one View Transition, with `className` on
 *  <html> while it plays, so CSS can pick the motion: the clip reveal between
 *  themes (app/globals.css), or a theme's own move such as Hours' daypart wipe.
 *  The motion itself lives in CSS. Without View Transitions, `update` runs at
 *  once. `cleanup` runs when the transition ends, or at once. */
export function withViewTransition(className: string, update: (skip: () => void) => void | Promise<void>, cleanup?: () => void): void {
  const root = document.documentElement;
  if (typeof document.startViewTransition !== "function") {
    void update(() => {});
    cleanup?.();
    return;
  }
  if (active && active.className !== className) root.classList.remove(active.className);
  root.classList.add(className);
  const transition = document.startViewTransition(() => update(() => transition.skipTransition()));
  active = { transition, className };
  /* A skipped transition rejects `ready`. That is an expected end, not an error. */
  transition.ready.catch(() => {});
  const end = () => {
    if (active?.transition !== transition) return;
    active = null;
    root.classList.remove(className);
    cleanup?.();
  };
  transition.finished.then(end, end);
}

function waitForReady(): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      window.clearTimeout(timer);
      window.removeEventListener("themeready", onReady);
      resolve(ok);
    };
    const onReady = () => done(true);
    const timer = window.setTimeout(() => done(false), READY_MS);
    window.addEventListener("themeready", onReady);
  });
}

/** The theme after the current one. The Next theme button reads it once per
 *  theme, then uses that slug for its label, its preload and its click. */
export function nextSlug(): ThemeSlug {
  return THEME_SLUGS[(THEME_SLUGS.indexOf(resolveTheme()) + 1) % THEME_SLUGS.length];
}

/* A full load forgets that the visitor pressed "Next theme", so this carries
   it to the next page, where Hero.tsx moves focus to the <h1>. */
const FOCUS_KEY = "theme-focus";

/** True once after nextTheme() left a /theme/<slug>/ page. */
export function takeFocusRequest(): boolean {
  try {
    const asked = sessionStorage.getItem(FOCUS_KEY) !== null;
    sessionStorage.removeItem(FOCUS_KEY);
    return asked;
  } catch {
    return false;
  }
}

/* The second move between themes: three sheets in the next theme's colours
   rise one after another and cover the page, the theme changes under them, and
   they lift away top sheet first. The top sheet is the next page's own paper.
   Reference only: the colour stack in Kopp reel "7 page transitions". */
const SHEETS = ["--color-accent", "--color-paper-2", "--color-paper"];
const SHEET_MS = 420;
const SHEET_GAP_MS = 90;

/* "Next theme" alternates between the clip reveal and the colour stack. */
let stackTurn = false;
let stacking = false;

async function colourStack(next: ThemeSlug, swap: () => void): Promise<void> {
  const root = document.documentElement;
  const current = root.dataset.theme ?? "";
  /* Each theme's tokens hang off <html>, so read the next theme's colours by
     setting it for one style pass. Nothing paints in between. */
  root.dataset.theme = next;
  const tokens = getComputedStyle(root);
  const colours = SHEETS.map((name) => tokens.getPropertyValue(name));
  root.dataset.theme = current;

  const sheets = colours.map((colour) => {
    const sheet = document.createElement("div");
    sheet.className = "vt-sheet";
    sheet.setAttribute("aria-hidden", "true");
    sheet.style.background = colour;
    document.body.append(sheet);
    return sheet;
  });
  const move = (sheet: HTMLElement, from: string, to: string, turn: number) =>
    sheet.animate([{ transform: from }, { transform: to }], {
      duration: SHEET_MS,
      delay: turn * SHEET_GAP_MS,
      easing: "cubic-bezier(0.76, 0, 0.24, 1)",
      fill: "both",
    }).finished;

  stacking = true;
  root.classList.add("theme-switching");
  try {
    await Promise.all(sheets.map((s, i) => move(s, "translateY(100%)", "none", i)));
    const ready = waitForReady();
    swap();
    await ready;
    await Promise.all(sheets.map((s, i) => move(s, "none", "translateY(-100%)", sheets.length - 1 - i)));
  } finally {
    sheets.forEach((s) => s.remove());
    root.classList.remove("theme-switching");
    stacking = false;
  }
}

/** Switch to `next` and tell the page. On a /theme/<slug>/ route the
 *  URL would keep forcing the old theme, so that case navigates home instead.
 *
 *  Presses alternate between two moves. The clip reveal runs inside a View
 *  Transition: the old page moves up and the new page opens out of a small box
 *  (app/globals.css); without View Transitions the page swaps at once. The
 *  other is the colour stack above. Reduced motion swaps at once. */
export function nextTheme(next: ThemeSlug): void {
  if (stacking) return;
  store(next);
  if (forcedSlug()) {
    try {
      sessionStorage.setItem(FOCUS_KEY, "1");
    } catch {
      /* Blocked storage: the page still changes, without the focus move. */
    }
    window.location.assign("/");
    return;
  }
  const root = document.documentElement;
  const swap = () => {
    root.dataset.theme = next;
    window.dispatchEvent(new Event("themechange"));
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    swap();
    return;
  }
  const stack = stackTurn;
  stackTurn = !stackTurn;
  if (stack) {
    void colourStack(next, swap);
    return;
  }
  root.style.setProperty("--vt-old-y", `${window.scrollY}px`);
  root.style.setProperty("--vt-old-paper", getComputedStyle(document.body).backgroundColor);
  /* The theme's own transitions stay off while the pictures move
     (ui-guidelines section 6). */
  withViewTransition("theme-switching", async (skip) => {
    const ready = waitForReady();
    swap();
    /* A late chunk would animate the empty placeholder: swap at once instead. */
    if (!(await ready)) skip();
  }, () => {
    root.style.removeProperty("--vt-old-y");
    root.style.removeProperty("--vt-old-paper");
  });
}

export function rotationScript(): string {
  return `(function(){try{var s=${JSON.stringify(THEME_SLUGS)},k=${JSON.stringify(STORAGE_KEY)},w=${WEEK_MS},t=null;` +
    `var m=location.pathname.match(/^\\/theme\\/([^/]+)/);if(m&&s.indexOf(m[1])>-1)t=m[1];` +
    `var p=location.pathname.split("/")[1];if(!t&&${JSON.stringify(PINNED)}.indexOf(p)>-1)t=p;` +
    `if(!t){try{var v=localStorage.getItem(k);if(v&&s.indexOf(v)>-1)t=v;}catch(e){}}` +
    `if(!t)t=s[Math.floor(Date.now()/w)%s.length];` +
    `document.documentElement.setAttribute("data-theme",t);${daypartScript()}}catch(e){}})();`;
}
