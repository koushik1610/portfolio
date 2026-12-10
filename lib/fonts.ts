import localFont from "next/font/local";

/* ─────────────────────────────────────────────────────────────────────────────
   EVERY FACE ON THE SITE, self-hosted from public/fonts (latin subsets from
   Fontsource, all SIL OFL 1.1). Never a CDN, never next/font/google, which
   fetches at build time and makes CI depend on a third party.

   `preload: false` is the line that matters. The default preloads every face
   on every page, which would download every theme's type to render one. With
   it off, a browser fetches a face only when rendered text resolves to it, so a
   visitor pays for the active theme's faces and nothing else. The cost is a
   short swap on a cold load, softened by the metric-matched fallback.

   Each theme's tokens.css names its faces as
     --font-display: var(--nf-host-grotesk), "Host Grotesk", ui-sans-serif, ...
   keeping the literal family name so Hallmark's font gates can read it.
───────────────────────────────────────────────────────────────────────────── */

/* next/font requires literal options at every call, so display and preload
   are repeated rather than spread from a shared object. */

/* line, rack, wall, and the résumé. */
const bevan = localFont({ display: "swap", preload: false, src: "../public/fonts/Bevan-400.woff2", weight: "400", variable: "--nf-bevan" });
const radioCanada = localFont({ display: "swap", preload: false, src: "../public/fonts/RadioCanada-var.woff2", weight: "300 700", variable: "--nf-radio-canada" });
const monaSans = localFont({ display: "swap", preload: false, src: "../public/fonts/MonaSans-var.woff2", weight: "200 900", declarations: [{ prop: "font-stretch", value: "75% 125%" }], variable: "--nf-mona-sans" });
const epilogue = localFont({ display: "swap", preload: false, src: "../public/fonts/Epilogue-var.woff2", weight: "100 900", variable: "--nf-epilogue" });
const plexSans = localFont({ display: "swap", preload: false, src: "../public/fonts/IBMPlexSans-var.woff2", weight: "100 700", variable: "--nf-plex-sans" });
const plexMono = localFont({
  display: "swap",
  preload: false,
  src: [
    { path: "../public/fonts/IBMPlexMono-400.woff2", weight: "400" },
    { path: "../public/fonts/IBMPlexMono-500.woff2", weight: "500" },
  ],
  variable: "--nf-plex-mono",
});
/* unmask, flow. */
const archivo = localFont({ display: "swap", preload: false, src: "../public/fonts/Archivo-var.woff2", weight: "100 900", variable: "--nf-archivo" });
const familjen = localFont({ display: "swap", preload: false, src: "../public/fonts/FamiljenGrotesk-var.woff2", weight: "400 700", variable: "--nf-familjen" });
/* orb, in the faces it always had. */
const instrumentSerif = localFont({
  display: "swap",
  preload: false,
  src: [
    { path: "../public/fonts/InstrumentSerif-400.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/InstrumentSerif-400i.woff2", weight: "400", style: "italic" },
  ],
  variable: "--nf-instrument-serif",
});
const geist = localFont({ display: "swap", preload: false, src: "../public/fonts/Geist-var.woff2", weight: "100 900", variable: "--nf-geist" });

/** All font variable classes, for <html className>. */
export const fontVariables = [
  bevan, radioCanada, monaSans, epilogue, plexSans, plexMono, archivo, familjen, instrumentSerif, geist,
].map((f) => f.variable).join(" ");
