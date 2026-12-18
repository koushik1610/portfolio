# Design tools

Which tools and skills we use to build themes, and which we checked and dropped.
Checked 2026-12-13. Update this file when a tool is added, dropped or changes its terms.

## Rule

1. Free only.
2. No sign-up and no account.
3. No purchase and no paid plan.
4. "Keep" means cleared to install if the owner approves. Nothing new is installed without the owner's approval.

`docs/theme-workflow.md` says when to use each skill. `docs/asset-sources.md` lists the licence of every library and asset.

## In use

| Tool | Kind | What we use it for |
|---|---|---|
| Hallmark | Skill and linter | New design and new pages. Its `sloplint --render` linter must report 0 FAIL on every theme |
| impeccable | Skill | Audit and polish of a theme that exists |
| emil-design-eng | Skill | Details: press feedback, hover, icon swaps, transitions |
| gsap-core, gsap-timeline, gsap-scrolltrigger, gsap-plugins, gsap-react | Skills | Scroll-driven and timed motion |
| reanimate | Skill | Capture a reference and compare our build with it side by side |
| img2threejs | Skill | A 3D model from a reference image |
| portfolio-design-council | Skill | A score floor before the owner sees a theme: composite 90 or more, no seat below 80. It is not the gate |
| GSAP | Library | Timelines, SplitText and ScrollTrigger. Add only the plugins a theme uses |
| Lenis | Library | Smooth scroll, only where the reference scrolls that way |
| three.js | Library | WebGL scenes. Lab's specimen uses it |
| `scripts/check-themes.mjs`, `scripts/tell-scan.sh` | Repo scripts | `npm run check`: scoped selectors, tokens, stamps and the tell catalog |
| `scripts/smoke.mjs` | Repo script | Loads every theme from `out/` and checks the h1, the Email me control and overflow at 375 |
| ffmpeg | CLI | Grades and resizes the owner's photos, and cuts reference video into frames |
| Hairline | Library | One small line figure as an accent. Lab uses the `vault` figure beside the baseline. It answers a fine pointer only and holds still under reduced motion. Installed 2026-12-15 (MIT, `docs/asset-sources.md`) |
| [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 | Claude Code plugin | A second-opinion slop audit on a finished theme. Audit only: fixes go through impeccable. No image service connected. Installed 2026-12-15 as `unslop@heydamir` |

## Checked on 2026-12-13

| Tool | Licence | Cost and account | Verdict |
|---|---|---|---|
| [Hairline](https://github.com/lucasmarkes/hairline) | MIT | Free, no account | **Keep, optional.** 33 isometric line figures that react to the pointer, for React or plain DOM, with no dependencies. Nothing we use ships ready-made interactive line art. Figures such as `terminal`, `vault`, `padlock` and `branches` suit a cloud security portfolio. Use it as an accent in one theme, not as a whole style. Owner approved 2026-12-15. Installed, see [Audits and adoptions](#audits-and-adoptions) |
| [Unslop](https://github.com/heydamir/unslop) | CC BY 4.0 (attribution required) | Free, no account | **Keep, audit only.** A Claude Code plugin that audits AI-looking UI and fixes it in ordered passes. It overlaps impeccable and Hallmark, so use it only as a second-opinion audit on a finished theme. Do not connect an image service (fal, Replicate, OpenAI): those need keys, and generated hero images break the real-photos rule. Owner approved 2026-12-15. Installed, see [Audits and adoptions](#audits-and-adoptions) |
| [Astryx](https://github.com/meta/astryx) | MIT | Free | **Drop.** Poor fit. It is a product-UI component system (React plus StyleX) that gives app screens one consistent look. That works against bespoke portfolio themes |
| [Mobbin MCP](https://github.com/mobbin/mobbin-mcp-server) | MIT (server code) | Needs a paid plan and a sign-in | **Drop.** The Free plan does not include the MCP. Pro starts at $10 a month |
| [21st.dev MCP](https://github.com/21st-dev/magic-mcp) | ISC (server code) | Needs a sign-in or an API key. The free tier allows 2 component copies a day | **Drop.** It needs an account. Its components are generic shadcn-style parts that Hallmark and impeccable steer away from. You may browse the website without an account for ideas, as reference only |

## Audits and adoptions

| Date | Tool | Scope | Verdict |
|---|---|---|---|
| 2026-12-15 | Hairline 0.5.1 | Orb, Reveal and Lab compared side by side | **Adopted in Lab only.** The `vault` figure sits beside the baseline, at desktop widths only, in the theme's greys. On Orb the figures read as clip-art next to the serif. Reveal already has a flat illustration per project |
| 2026-12-15 | Unslop (`896748a`) | Orb, Reveal and Lab on main (`b061e02`) | **Keep as an audit pass.** It caught 10 kinds of problem that sloplint passed: what an image shows (Orb's glowing-grid film, Reveal's robot plate), text over a busy visual, an accent used on more than 20 labels, 700-weight headings, Title Case, a period at the end of a heading, a badge on every row, scroll-driven motion, and two themes sharing one skeleton. sloplint still owns word budgets, section counts, orphans and container widths. Run both. The full list is in `.hallmark/weekly/2026-12-15/unslop-audit.md` (local) |

Unslop is by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), https://github.com/heydamir/unslop, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This repo uses it as a tool and ships none of its text.

## Next steps

1. Triage the Unslop findings: impeccable for the Lab accent and the Lab notes contrast, the owner for Orb's film and Reveal's heading weight.

## Leads not yet checked

- nate-zz/DeSlop and Vinayak-Shukla-03/anti-ai-slop: free anti-slop skills. Unvetted.
