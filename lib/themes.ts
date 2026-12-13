/* ─────────────────────────────────────────────────────────────────────────────
   THEME REGISTRY. Rebuilt 2026-10-31 under Hallmark (github.com/nutlope/hallmark).

   Twelve themes. On 2026-12-10 the owner kept line, rack and wall, brought orb
   back, and asked for two new ones (unmask, flow); detect, nudge, board, waterline and lock joined that night, and reveal on 2026-12-12. The other twelve are in
   git history. A theme's colours and faces live in its own
   `components/layouts/<slug>/tokens.css`, scoped to `:root[data-theme="<slug>"]`,
   so this file holds identity only. The old `vars` contract and the
   `layout`/`id` split are gone: one slug names the theme, its folder, its route
   and its data-theme value.

   Order is the rotation order, alternating ground so consecutive weeks do not
   repeat a mode.
───────────────────────────────────────────────────────────────────────────── */

export const THEME_SLUGS = ["detect", "nudge", "board", "waterline", "lock", "unmask", "line", "wall", "orb", "rack", "flow", "reveal"] as const;

export type ThemeSlug = (typeof THEME_SLUGS)[number];

export interface Theme {
  slug: ThemeSlug;
  /** Display name, used by the "Next theme" control. */
  name: string;
  /** Hallmark genre, passed to sloplint. */
  genre: "modern-minimal" | "editorial" | "atmospheric" | "playful";
}

export const themes: ReadonlyArray<Theme> = [
  { slug: "detect", name: "Detect", genre: "playful" },
  { slug: "nudge", name: "Nudge", genre: "playful" },
  { slug: "board", name: "Board", genre: "playful" },
  { slug: "waterline", name: "Waterline", genre: "playful" },
  { slug: "lock", name: "Lock", genre: "playful" },
  { slug: "unmask", name: "Unmask", genre: "atmospheric" },
  { slug: "line", name: "Line", genre: "atmospheric" },
  { slug: "wall", name: "Wall", genre: "atmospheric" },
  { slug: "orb", name: "Orb", genre: "editorial" },
  { slug: "rack", name: "Rack", genre: "playful" },
  { slug: "flow", name: "Flow", genre: "editorial" },
  { slug: "reveal", name: "Reveal", genre: "editorial" },
];

export const isThemeSlug = (s: string): s is ThemeSlug =>
  (THEME_SLUGS as ReadonlyArray<string>).includes(s);

export const themeBySlug = (slug: ThemeSlug): Theme =>
  themes.find((t) => t.slug === slug)!;
