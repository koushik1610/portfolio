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

## Checked on 2026-12-13

| Tool | Licence | Cost and account | Verdict |
|---|---|---|---|
| [Hairline](https://github.com/lucasmarkes/hairline) | MIT | Free, no account | **Keep, optional.** 33 isometric line figures that react to the pointer, for React or plain DOM, with no dependencies. Nothing we use ships ready-made interactive line art. Figures such as `terminal`, `vault`, `padlock` and `branches` suit a cloud security portfolio. Use it as an accent in one theme, not as a whole style. Pending the owner's install approval |
| [Unslop](https://github.com/heydamir/unslop) | CC BY 4.0 (attribution required) | Free, no account | **Keep, audit only.** A Claude Code plugin that audits AI-looking UI and fixes it in ordered passes. It overlaps impeccable and Hallmark, so use it only as a second-opinion audit on a finished theme. Do not connect an image service (fal, Replicate, OpenAI): those need keys, and generated hero images break the real-photos rule. Pending the owner's install approval |
| [Astryx](https://github.com/meta/astryx) | MIT | Free | **Drop.** Poor fit. It is a product-UI component system (React plus StyleX) that gives app screens one consistent look. That works against bespoke portfolio themes |
| [Mobbin MCP](https://github.com/mobbin/mobbin-mcp-server) | MIT (server code) | Needs a paid plan and a sign-in | **Drop.** The Free plan does not include the MCP. Pro starts at $10 a month |
| [21st.dev MCP](https://github.com/21st-dev/magic-mcp) | ISC (server code) | Needs a sign-in or an API key. The free tier allows 2 component copies a day | **Drop.** It needs an account. Its components are generic shadcn-style parts that Hallmark and impeccable steer away from. You may browse the website without an account for ideas, as reference only |

## Next steps

1. If the owner approves Hairline: add it to one theme as an accent and add an MIT row to `docs/asset-sources.md`. Done when one figure renders and respects `prefers-reduced-motion`.
2. If the owner approves Unslop: run it as an audit on one finished theme with no image service connected. Done when the audit list is saved and each finding is triaged against impeccable's output.

## Leads not yet checked

- nate-zz/DeSlop and Vinayak-Shukla-03/anti-ai-slop: free anti-slop skills. Unvetted.
