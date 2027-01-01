<!-- back to top anchor -->
<a id="readme-top"></a>

<!-- PROJECT SHIELDS -->
[![Stargazers][stars-shield]][stars-url]
[![Forks][forks-shield]][forks-url]
[![Issues][issues-shield]][issues-url]
[![LinkedIn][linkedin-shield]][linkedin-url]

<!-- PROJECT HEADER -->
<br />
<div align="center">

<h3 align="center">koushik.io</h3>

  <p align="center">
    Personal site for Koushik Kotamraju, Principal Technical Security Engineer at Yahoo. Eleven themes (Orb, Reveal, Lab, Hours, Card, Horizon, Marble, Datum, Studio, Threshold and Line), each one a different design, all reading from one content layer.
    <br />
    <br />
    <a href="https://koushik.io"><strong>View the live site</strong></a>
    &middot;
    <a href="https://koushik.io/resume/">Résumé</a>
    &middot;
    <a href="https://github.com/koushik1610/portfolio/issues/new?labels=bug">Report a bug</a>
  </p>
</div>

---

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About the project</a>
      <ul>
        <li><a href="#built-with">Built with</a></li>
        <li><a href="#the-themes">The themes</a></li>
        <li><a href="#how-it-fits-together">How it fits together</a></li>
      </ul>
    </li>
    <li><a href="#getting-started">Getting started</a></li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

---

<!-- ABOUT THE PROJECT -->
## About the project

A personal site that shows one of eleven themes. A new visitor gets the week's theme and keeps it on later visits; "Next theme" in each theme's nav moves to the next one. Every theme carries the same facts: who they are and at what level, the AWS baseline they own, the work with its honest build status, at least one decision record with the option they rejected, their career, and a way to reach them.

The themes were rebuilt in October 2026 with [Hallmark](https://github.com/nutlope/hallmark), a design skill whose linter fails the defaults generated pages fall into (eyebrows, tracked capitals, a centred template, invented numbers). On 2026-12-13 the owner kept orb, an older theme brought back, and reveal, added the day before, and retired the rest. Lab was added the same day, Hours on 2026-12-23, and Card, Horizon, Marble, Datum and Line after it. The retired themes are in git history, and their old `/theme/<slug>/` links send the visitor home. Every waiver is written into the page's own stylesheet with its reason. Orb keeps the look it had before that linter arrived.

### Design rules

- **One content layer.** Every sentence comes from `lib/profile.ts` and every number from `lib/stats.ts`. A theme never types a fact, so a correction lands everywhere at once.
- **Show the judgment.** Each theme renders a decision record with the rejected alternative at equal weight.
- **Honest status.** Research is labelled research and a half-built system says which half.
- **Email comes first.** Every theme puts Email on its first screen, ahead of the résumé.
- **Accessible by construction.** One `<h1>`, a skip link, visible focus, 44px targets, computed contrast, reduced motion respected, and no content that waits on an animation.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built with

* [![Next][Next.js]][Next-url]
* [![TypeScript][TypeScript]][TypeScript-url]

Static export to GitHub Pages. Plain scoped CSS, no framework. Fonts are self-hosted woff2 files in `public/fonts` (all SIL OFL), loaded through `next/font/local` with preloading off, so a visitor downloads only the active theme's faces. Reveal pins its scroll stage at every size and runs the planes with GSAP; Lenis smooths the scroll on wide screens with a mouse only, both in its own chunk, and reduced motion leaves everything in place. Horizon's circular reveal uses a CSS view timeline where supported and the same transform from the scroll position through `watchCover` where not. Hours moves one cut-out figure down the whole page from the scroll position (`components/layouts/hours/travel.ts` and `useFall.ts`), with no extra dependency; under reduced motion each drawing rests in the text. Lab draws its particle specimen with three.js in one draw call, stops it when off screen, and shows one still frame under reduced motion. Marble draws its ground with one WebGL2 shader, under the same two rules, and shows a still gradient without WebGL2.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### The themes

`lib/themes.ts` is the source of truth.

| Theme | Hallmark material | What carries it | Ground |
|---|---|---|---|
| `orb` | Own, from before Hallmark | A film of drifting light behind translucent sheets, serif type, no accent | Grey |
| `reveal` | Custom | A full-bleed photograph with their name set between them and the background on the first frame, and the planes part on scroll | Black |
| `lab` | Custom | A particle specimen turns behind the name on a dark ground, short mono notes sit at the right, and the projects below are filed as studies with area filters | Near-black |
| `hours` | Custom | The owner's three ink drawings travel with the text: he sits in front of his name, stands beside the statement, falls past every project and role, and lands back at the desk, as day turns to night | Warm paper, brown dusk, near-black night, lit sheets |
| `card` | Custom | A deck of printed cards to flick through, the portrait card in front | Warm neutral |
| `horizon` | Custom | The career is a route along a planet's rim, and daylight opens out of the horizon on scroll | Night navy, then daylight |
| `marble` | Custom | A slow sheet of marbled colour sweeps in from the top right behind a very large name | White |
| `datum` | Custom | The owner's name sits on its own font metric hairlines with real-value tags, beside a sticky spec panel and a ruled ledger, with a proof-red decision slab below | Light paper |
| `studio` | Custom | A dark studio room: the scroll walks a camera from the owner's desk drawing to a wall terminal that types, past seven pinned sheets that come forward one at a time, and back to the desk | Near-black room, lit sheets |
| `threshold` | Custom | A red door stands alone on still water; the scroll walks through it into a desert, a snowfield, a meadow and a night, with the work standing beside the path, and the last door leads back to the water | Five landscapes, then deep violet |
| `line` | Custom | The scroll walks a camera along one conveyor hall, through five stations and a gate; below it a belt seen from above carries one numbered parcel for each project | Warm paper, one green slab |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### How it fits together

```
lib/profile.ts, lib/stats.ts      every sentence and every number
lib/resume.ts                     generated from the Ascend master by scripts/sync-resume.py
lib/themes.ts                     the slugs, names, and Hallmark genres
lib/rotation.ts                   which theme a visitor sees, and the pre-paint <head> script
components/layouts/_shared/scrollStage.ts   shared scroll progress for a cover range (Horizon)
components/layouts/hours/travel.ts the Hours fall, stand and light as pure functions of scroll position
lib/fonts.ts                      every face, self-hosted
components/Hero.tsx               slug to rendered theme (a Record, so a missing theme fails the build)
components/themeLoaders.ts        slug to theme chunk (a Record too)
components/HurryPanel.tsx         the "In a hurry?" short version
components/SiteControls.tsx       "Next theme", "Copy email" and "Ask an AI about me"
components/icons/                 icon paths from itshover (Apache-2.0), animated with CSS
components/layouts/<slug>/        <Name>Hero.tsx, styles.css, tokens.css
app/globals.css                   the shared base every theme inherits
app/resume/                       one neutral, print-first résumé for all themes
app/experiments/                  public AI builds, their evidence and limits (records in lib/experiments.ts)
```

Each theme's colours and faces live in its `tokens.css`, scoped to `:root[data-theme="<slug>"]`. All the token files load up front (about 2 KB each), so colours resolve the moment the head script sets `data-theme`, before the theme's own code arrives. Every rule in a theme's `styles.css` starts with its `[data-theme]` selector, because theme CSS stays loaded after a rotation.

`npm run check` runs `scripts/check-themes.mjs`, which fails on an unscoped selector, a colour or font literal outside `tokens.css`, a face that `lib/fonts.ts` does not register, a missing Hallmark stamp, or a theme missing the decision record, the action row, the controls, or the screen-reader summary. Then `scripts/tell-scan.sh` and ESLint. `npm test` runs the theme helper tests. `npm run smoke` loads every theme from the served export and checks for one h1 that reads the name, the Email me control and no horizontal scroll at 375px.

The design rules every theme follows beyond Hallmark are in `docs/ui-guidelines.md`.

How we work:

- `docs/theme-workflow.md`: the step-by-step method for building a theme, and what we learned from each one.
- `docs/design-tools.md`: the tools and skills we use, and the ones we checked and dropped.
- `docs/plan.md`: the current plan and next steps.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- GETTING STARTED -->
## Getting started

Node.js 22.6 or later.

```sh
git clone https://github.com/koushik1610/portfolio.git
cd portfolio
npm install
npm run dev        # http://localhost:3000
npm run check      # theme rules and lint
npm test           # theme helper tests
npm run build      # static export to out/
```

`npm run smoke` needs `out/` served on port 4311 and `HALLMARK_PUPPETEER` set to a folder that holds puppeteer-core. The header of `scripts/smoke.mjs` shows the commands.

To lint a theme with Hallmark, build, serve `out/`, and point sloplint at the theme's route:

```sh
npx serve out -l 4173
node ~/.claude/skills/hallmark/scripts/sloplint.mjs components/layouts/reveal --genre editorial --render --url http://localhost:4173/theme/reveal/
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- USAGE -->
## Usage

**A specific theme:** `/theme/<slug>/`, for example `/theme/reveal/`. These links are stable to share. A retired slug is listed in `RETIRED_SLUGS` in `lib/themes.ts`, and its page redirects home.

**Updating the résumé:** edit the bullet selection in `scripts/sync-resume.py`, then `npm run sync-resume`. Bullets are copied verbatim from the master; the script never rewords them.

**Adding a theme:**
1. Add the slug to `THEME_SLUGS` and an entry to `themes` in `lib/themes.ts`.
2. Create `components/layouts/<slug>/` with `<Name>Hero.tsx`, `styles.css`, and `tokens.css` (start from `theme.mjs scaffold <slug>` and scope the token block).
3. Add the slug to `IMPORTS` in `components/themeLoaders.ts` and to `HEROES` in `components/Hero.tsx`, a face to `lib/fonts.ts` if needed, and the token import to `app/layout.tsx`.
4. `npm run check`, `npm run build`, then sloplint the route.

**AI-readable profile:** [`/llms.txt`](https://koushik.io/llms.txt) is a plain-text profile generated from the same master. The "Ask an AI about me" links open each tool with a prompt pointing at it.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- CONTACT -->
## Contact

**Koushik Kotamraju**, Principal Technical Security Engineer

[![LinkedIn][linkedin-shield]][linkedin-url]

- Email: [koushik.kotamraju1610@gmail.com](mailto:koushik.kotamraju1610@gmail.com)
- Site: [koushik.io](https://koushik.io)
- GitHub: [@koushik1610](https://github.com/koushik1610)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- ACKNOWLEDGMENTS -->
## Acknowledgments

* [nutlope/hallmark](https://github.com/nutlope/hallmark), the theme materials and the linter
* [itshover](https://github.com/itshover/itshover), icon paths (Apache-2.0)
* [Fontsource](https://fontsource.org) for the open-licensed font files
* [othneildrew/Best-README-Template](https://github.com/othneildrew/Best-README-Template)
* [shields.io](https://shields.io)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- MARKDOWN LINKS & IMAGES -->
[stars-shield]: https://img.shields.io/github/stars/koushik1610/portfolio.svg?style=for-the-badge
[stars-url]: https://github.com/koushik1610/portfolio/stargazers
[forks-shield]: https://img.shields.io/github/forks/koushik1610/portfolio.svg?style=for-the-badge
[forks-url]: https://github.com/koushik1610/portfolio/network/members
[issues-shield]: https://img.shields.io/github/issues/koushik1610/portfolio.svg?style=for-the-badge
[issues-url]: https://github.com/koushik1610/portfolio/issues
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[linkedin-url]: https://linkedin.com/in/koushikkotamraju

[Next.js]: https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white
[Next-url]: https://nextjs.org/
[TypeScript]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[TypeScript-url]: https://www.typescriptlang.org/
