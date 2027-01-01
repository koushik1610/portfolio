/* ─────────────────────────────────────────────────────────────────────────────
   THEME REGISTRY. Rebuilt 2026-10-31 under Hallmark (github.com/nutlope/hallmark).

   Eleven themes: orb, reveal (added 2026-12-12), lab (added 2026-12-13),
   hours (added 2026-12-17, its three ink drawings and ground change with
   scroll), card, horizon, marble, datum, studio, threshold and line (an older
   theme, rebuilt and brought back on 2027-01-01).
   On 2026-12-13 the owner
   retired detect, nudge, board, waterline, lock, unmask, wall, rack and
   flow; they and every earlier theme are in git history. Their old
   /theme/<slug>/ URLs redirect home (RETIRED_SLUGS below). A theme's colours
   and faces live in its own `components/layouts/<slug>/tokens.css`, scoped to `:root[data-theme="<slug>"]`,
   so this file holds identity only. The old `vars` contract and the
   `layout`/`id` split are gone: one slug names the theme, its folder, its route
   and its data-theme value.

   Order is the rotation order, alternating ground so consecutive weeks do not
   repeat a mode.
───────────────────────────────────────────────────────────────────────────── */

export const THEME_SLUGS = ["orb", "reveal", "lab", "hours", "card", "horizon", "marble", "datum", "studio", "threshold", "line"] as const;

export type ThemeSlug = (typeof THEME_SLUGS)[number];

export interface Theme {
  slug: ThemeSlug;
  /** Display name, used by the "Next theme" control. */
  name: string;
  /** Hallmark genre, passed to sloplint. */
  genre: "modern-minimal" | "editorial" | "atmospheric" | "playful";
}

export const themes: ReadonlyArray<Theme> = [
  { slug: "orb", name: "Orb", genre: "editorial" },
  { slug: "reveal", name: "Reveal", genre: "editorial" },
  { slug: "lab", name: "Lab", genre: "atmospheric" },
  { slug: "hours", name: "Hours", genre: "editorial" },
  { slug: "card", name: "Card", genre: "editorial" },
  { slug: "horizon", name: "Horizon", genre: "atmospheric" },
  { slug: "marble", name: "Marble", genre: "playful" },
  { slug: "datum", name: "Datum", genre: "editorial" },
  /* studio: dark studio room, seven wall sheets and a terminal; the scroll walks the camera through the room. Contrast: sheet ink #17140f on sheet #f1ebdc 15.44:1; terminal green #63e895 on #070908 12.84:1; amber #efbd66 on #070908 11.55:1; cream #f2ecdd on #070908 16.94:1; page ink #f2ecdd on ground #0b0d0f 16.52:1; muted #b6ad9a on #0b0d0f 8.74:1; accent #63e895 on #0b0d0f 12.52:1. Accent budget: terminal green only, plus focus ring amber; no other accent. */
  { slug: "studio", name: "Studio", genre: "atmospheric" },
  { slug: "threshold", name: "Threshold", genre: "atmospheric" },
  { slug: "line", name: "Line", genre: "modern-minimal" },
];

export const isThemeSlug = (s: string): s is ThemeSlug =>
  (THEME_SLUGS as ReadonlyArray<string>).includes(s);

export const themeBySlug = (slug: ThemeSlug): Theme =>
  themes.find((t) => t.slug === slug)!;

/** Slugs whose /theme/<slug>/ page is now a static redirect to the home page,
 *  so a link shared before 2026-12-13 still lands somewhere. Never reuse one
 *  of these for a new theme without removing it here. */
export const RETIRED_SLUGS = ["detect", "nudge", "board", "waterline", "lock", "unmask", "wall", "rack", "flow"] as const;
