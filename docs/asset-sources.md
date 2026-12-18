# Asset sources

Free tools and asset sites for koushik.io themes, with what each licence allows.
Checked 2026-12-12. Rows marked 2026-12-16 or 2026-12-17 were checked on that date. Terms change. Read a source's current terms before you copy from it.

This file sits beside `docs/ui-guidelines.md` and `.hallmark/BUILD-SPEC.md`. Those files still bind.

## Rules

1. Use only real photos of the owner. Do not use stock photos, generated people, drawn avatars or toy props.
   One exception: Hours shows the owner's own ink sketch (2026-12-17, decision 14). See [Adopted](#adopted).
2. Start each theme from a named reference. Compare the build with the reference side by side before review.
3. This repo is public. Anything committed here is redistributed. Do not commit code, prompts, fonts or media
   from a source that forbids redistribution.
4. "Reference only" means: study the layout and the motion, then write our own code. Do not copy markup,
   assets or text.
5. When you copy code, keep its licence notice:
   - Put a comment at the top of the file with the source, the licence and what changed.
   - Put the licence text in `public/licenses/<name>.txt`. `components/icons/SiteIcon.tsx` shows the pattern.
   - Add a row to [Adopted](#adopted).

## 1. Reference galleries

Use these for ideas only. Every entry is someone else's live site.

| Source | What it is | Notes |
|---|---|---|
| [Supahero](https://supahero.io/) | About 200 hero sections from real sites | Free |
| [Godly](https://godly.website/) | Experimental, motion-heavy sites | Free |
| [Awwwards](https://www.awwwards.com/) | Site of the Day archive, with judges' scores | Free to browse |
| [Minimal Gallery](https://minimal.gallery/) | Restrained, type-led sites | Free |
| [SiteInspire](https://www.siteinspire.com/) | Curated sites, filterable by style | Free |
| [Codrops](https://tympanus.net/codrops/) | WebGL, GSAP and CSS tutorials with demos | Demos are MIT. See section 2 |
| [MotionSites](https://motionsites.ai/) | Prompts and code for about 100 animated heroes | A few designs are free (for example AXON). Paid from $49. The licence allows a published site, but forbids sharing the prompt or source code. Use as reference only. Never commit its prompt text or code |
| [aswin-panengal/sky-portfolio](https://github.com/aswin-panengal/sky-portfolio) | A character on a chair falls through the sky. Checked 2026-12-17 | No licence (all rights reserved). Reference only. Copy no file, image or code |

## 2. Code we may copy

| Source | Licence | What we may do |
|---|---|---|
| [Codrops demos](https://tympanus.net/codrops/licensing/) | MIT, unless a demo says otherwise | Copy and change. Keep the MIT notice. Do not reuse the demo images: they belong to their makers |
| [Magic UI](https://magicui.design/) | MIT | Copy and change. Keep the notice |
| [Motion Primitives](https://motion-primitives.com/) | MIT | Copy and change. Keep the notice |
| [Cult UI](https://www.cult-ui.com/) | MIT | Copy and change. Keep the notice |
| [Animata](https://animata.design/) | MIT | Copy and change. Keep the notice |
| [Uiverse](https://uiverse.io/) | MIT | Copy and change. Keep the notice |
| [shadcn/ui](https://ui.shadcn.com/) | MIT | Copy and change. Keep the notice |
| [React Bits](https://reactbits.dev/) | MIT with Commons Clause | Use in the site. Do not sell the component itself |
| [21st.dev](https://21st.dev/) | Set per component | Read the licence on the component page. The site terms require a visible link back to that page when a component is copied. Do not reuse its preview media |
| [Aceternity UI](https://ui.aceternity.com/) (free components) | Aceternity License | Allows use in a site, but forbids redistributing source files. Reference only |
| [Originkit](https://originkit.dev/) | No licence found | Free plan: 3 copies a day. Reference only until a licence is published |
| [Transitions.dev](https://github.com/Jakubantalik/transitions.dev) | Transitions.dev License (custom). The tooling is MIT | Checked 2026-12-16. Use and change the transitions in our own site. Do not redistribute the library as a competing product. Keep the notice |
| [EvilCharts](https://github.com/legions-developer/evilcharts) | MIT | Checked 2026-12-16. Charts built on shadcn/ui and Recharts. Copy and change. Keep the notice. Recharts would be a new dependency, so the owner must allow it first |
| [UIArc](https://github.com/kuratlielia/uiarc) ([uiarc.dev](https://uiarc.dev/)) | MIT | Checked 2026-12-16. React components with calm motion. Copy and change. Keep the notice. The free repo only: see section 8 for the reverse-engineered Pro copy |
| [BoardUI](https://github.com/BoardUI/boardui) ([boardui.com](https://boardui.com/)) | MIT | Checked 2026-12-16. Free components only. Copy and change. Keep the notice |
| [Componentry](https://github.com/harshjdhv/componentry) ([componentry.dev](https://componentry.dev/)) | MIT | Checked 2026-12-17. Motion components through the shadcn CLI (`npx shadcn@latest add @componentry/<name>`). Copy and change. Keep the notice |
| [Space UI](https://github.com/usespaceui/ui) ([spaceui.one](https://spaceui.one/)), free components | MIT | Checked 2026-12-17. Use only the components in the MIT repo. The paid Pro tier is in section 8 |
| [Skecher UI](https://github.com/CoDesign-Spa27/skecher-ui) ([skecher-ui.com](https://skecher-ui.com/)) | No licence file, so all rights are reserved | Checked 2026-12-17. Reference only |
| [Planes](https://useplanes.com/) | Not found. A directory says a small free set and a $99 Pro licence | Checked 2026-12-17, not confirmed: the site did not answer. Reference only |

## 3. Animation and rendering libraries

| Library | Licence | Notes |
|---|---|---|
| [three.js](https://threejs.org/) | MIT | In use: 0.187.0, for the Lab specimen (`components/layouts/lab/sphere.ts`) |
| [postprocessing](https://github.com/pmndrs/postprocessing) | Zlib | Bloom, grain and depth of field for three.js |
| [OGL](https://github.com/oframe/ogl) | Unlicense | Small WebGL library for image and shader effects |
| [GSAP](https://gsap.com/) | Standard "No Charge" License | Free, including ScrollTrigger, SplitText and Flip. The only prohibited use is a no-code animation builder that competes with Webflow. The owner allowed it again on 2026-12-12 |
| [Lenis](https://lenis.darkroom.engineering/) | MIT | Smooth scroll. Used by most of the reference sites |
| [Hairline](https://github.com/lucasmarkes/hairline) | MIT | 33 isometric line figures that react to the pointer. No dependencies. In use: 0.5.1, one `vault` figure in Lab (`components/layouts/lab/LabHero.tsx`). Owner approved the install 2026-12-15 |
| [Motion](https://motion.dev/) | MIT | BUILD-SPEC removed it. Still removed: the 2026-12-12 allowance covers GSAP and Lenis only |
| [Theatre.js](https://www.theatrejs.com/) | Apache-2.0 | Timeline editor for three.js scenes |
| [curtains.js](https://www.curtainsjs.com/) | MIT | DOM images as WebGL planes |
| [vfx-js](https://amagi.dev/vfx-js/) | MIT | Shader effects on DOM elements |
| [Paper Shaders](https://shaders.paper.design/) | Apache-2.0 from version 0.0.77 | Older versions used PolyForm Shield. Pin the version |
| [ShaderGradient](https://shadergradient.co/) | MIT | Animated gradient meshes |
| [SplitType](https://github.com/lukePeavey/SplitType) | ISC | Splits text into lines, words and letters |
| [Rive runtime](https://rive.app/) | MIT | The runtime is free. The free editor plan is limited. Check export terms before use |
| [lottie-web](https://github.com/airbnb/lottie-web), [dotLottie](https://github.com/LottieFiles/dotlottie-web) | MIT | Players only. See section 6 for the animations |

## 4. Fonts

The rules in `docs/ui-guidelines.md` section 4 still apply.

| Source | Licence | Notes |
|---|---|---|
| [Google Fonts](https://fonts.google.com/) | Mostly SIL OFL | Self-host is allowed. Check the skip list first |
| [Fontshare](https://www.fontshare.com/), open-source faces | SIL OFL | Self-host is allowed |
| [Fontshare](https://www.fontshare.com/), closed-source faces | ITF Free Font License 2.0 (2026-08-17) | Free for web use. Self-hosting is allowed, but the licence forbids distribution through a repository, subsetting and format conversion. Load these faces from Fontshare's CSS. Do not commit the files |
| [Velvetyne](https://velvetyne.fr/) | Libre (mostly OFL) | Check the licence file in each download |
| [Velvetyne Libre Friends](https://velvetyne.fr/velvetyne-libre-friends) | Varies | A list of other libre foundries |
| [Use & Modify](https://usemodify.com/) | Varies (mostly OFL) | A directory. Check each face |
| [The League of Moveable Type](https://www.theleagueofmoveabletype.com/) | SIL OFL | Self-host is allowed |

## 5. Icons

| Source | Licence | Notes |
|---|---|---|
| [itshover](https://itshover.com/) | Apache-2.0 | In use |
| [Lucide](https://lucide.dev/) | ISC | |
| [Phosphor](https://phosphoricons.com/) | MIT | |
| [Tabler](https://tabler.io/icons) | MIT | |
| [Iconoir](https://iconoir.com/) | MIT | |

## 6. Textures, lighting and animations

| Source | Licence | Notes |
|---|---|---|
| [Poly Haven](https://polyhaven.com/) | CC0 | HDRIs and materials for lighting three.js scenes. Credit is requested, not required |
| [ambientCG](https://ambientcg.com/) | CC0 | Materials and textures |
| [LottieFiles](https://lottiefiles.com/) public animations | Lottie Simple License, or the creator's own terms | Read each animation's page. Most are illustrations, which fail rule 1 |
| [Shadertoy](https://www.shadertoy.com/) | CC BY-NC-SA 3.0 by default | Do not copy a shader unless its header gives a permissive licence |

## 7. Tools for the owner's photos

| Tool | Licence | Use |
|---|---|---|
| macOS Vision | System framework | Person cutouts. In use (`public/profile-cutout.webp`) |
| [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2), Small model | Apache-2.0 | Depth maps from a photo, for parallax and particle portraits. The Base, Large and Giant models are CC BY-NC 4.0: do not use them |
| [SAM 2](https://github.com/facebookresearch/sam2) | Apache-2.0 | Precise masks for hair and shoulders |
| [rembg](https://github.com/danielgatis/rembg) | MIT | Background removal. Check the licence of the model you load |
| [Blender](https://www.blender.org/) | GPL (the app) | Renders and baked lighting. The output is ours |
| [ffmpeg](https://ffmpeg.org/) | LGPL or GPL (the app) | Video loops and frame sequences. The output is ours |

## 8. Not used

| Source | Why |
|---|---|
| MotionSites code or prompts in this repo | Its licence forbids redistribution |
| Unicorn Studio, free plan | Personal and non-commercial use only, Unicorn branding, 8 publishes. The paid plan is $168 a year |
| Spline, free plan | Web exports carry a watermark |
| Kawaii Design text animations | No site or licence found |
| Generated worlds and characters | Rule 1 |
| ui.live | No licence terms. See `theme-plans/ASSET-CURATION-2026-11.md` (local) |
| [uiarc-pro-reverse](https://github.com/WheatXie/uiarc-pro-reverse) | Do not use. It calls itself a reconstruction of UIArc's paid library. Use the MIT [UIArc](https://github.com/kuratlielia/uiarc) repo instead (2026-12-16) |
| Space UI Pro ("All-Access" blocks and templates) | Do not use. It is paid, under the Space UI Commercial License Agreement (https://spaceui.one/license). The owner buys nothing (2026-12-17) |

## Adopted

| Asset | Source | Licence | Where | Notice |
|---|---|---|---|---|
| Contact and refresh icons | itshover | Apache-2.0 | `components/icons/SiteIcon.tsx` | `public/licenses/itshover.txt` |
| GSAP 3.15.1 (core, timeline, SplitText, ScrollTrigger), npm package, owner allowed it 2026-12-12 | [GSAP](https://gsap.com/) | Standard "No Charge" License | `components/layouts/reveal/motion.ts` | `public/licenses/gsap.txt` |
| Owner-supplied ink sketch (three panels: desk, standing, falling), 2026-12-17. Cropped into `public/hours/*.webp`; the laptop's brand logo retouched to a plain lid, nothing else changed | The owner | Owner's own artwork, Hours only, under the Hours exception (decision 14). The owner may appear as this sketch only in Hours. Every other theme keeps real photos | `components/layouts/hours/HoursHero.tsx` | None needed |
| EB Garamond 400 and 700, latin subset (Fontsource) | [EB Garamond](https://github.com/octaviopardo/EBGaramond12) | SIL OFL 1.1 | `public/fonts/EBGaramond-*.woff2`, `components/layouts/hours/tokens.css` | Same as the other self-hosted faces (`lib/fonts.ts`) |
| Lenis 1.3.28, npm package, owner allowed it 2026-12-12 | [Lenis](https://lenis.darkroom.engineering/) | MIT | `components/layouts/reveal/motion.ts` | `public/licenses/lenis.txt` |
| Hairline 0.5.1 (`vault` figure), npm package, owner approved it 2026-12-15 | [Hairline](https://github.com/lucasmarkes/hairline) | MIT | `components/layouts/lab/LabHero.tsx` | `public/licenses/hairline.txt` |
