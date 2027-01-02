# Theme workflow

How we build a koushik.io theme, step by step, as it works on 2026-12-13.
Update this file after each theme: add what worked and what failed to [What we learned](#what-we-learned).

This file sits beside these files. Each one still binds:

- `docs/weekly-theme-sprints.md`: the shipping bar and the Thursday run.
- `docs/asset-sources.md`: where assets come from and what each licence allows.
- `docs/ui-guidelines.md`: the design rules every theme follows.
- `docs/design-tools.md`: which tools and skills we use, and which we dropped.

## 1. Start from a named reference

1. Pick one reference before you write any code: a live site, a reel or a design.
2. Write its source URL and creator in the theme's plan.
3. A theme with no named reference does not ship.
4. A second reference is allowed for one idea. Name it too. Lab used AXON (MotionSites) as the main reference and Vesper (getlayers.ai) for one idea: an even dot lattice.

## 2. Check the licence

1. Find the reference in `docs/asset-sources.md`. If it is not there, check its current terms and add a row.
2. "Reference only" sources (MotionSites, Aceternity, Originkit, Shadertoy under its default licence): study the layout and the motion, then write our own code. Do not open or copy their code or prompts.
3. Copied open-source code keeps its licence:
   - Put a comment at the top of the file with the source, the licence and what changed.
   - Put the licence text in `public/licenses/<name>.txt`.
   - Add a row to the Adopted log in `docs/asset-sources.md`.
4. Use only real photos of the owner. A theme spec can make an exception only when the owner asks for one by name (Hours and Studio are the two exceptions so far).
5. Buy nothing and sign up for nothing.

## 3. Capture the reference

Use the `reanimate` skill before you build, so you have numbers to build to.

1. Capture the reference at 1280 wide and at 390 wide. If the reference has no phone version, use a centre crop of the 1280 frame and say so.
2. For motion, record frames at a fixed rate (30 fps for a transition, 5 fps for a slow loop).
3. Measure the timing, the easing, the distances and the layout from the frames.
4. Keep the captures in `.hallmark/weekly/<date>/<slug>/`. That folder is gitignored. Never commit reference media.

The clip reveal shows the method: we measured transition 3 of the Kopp reel at 30 fps, fitted the curve `cubic-bezier(0.58, 0.3, 0, 0.97)`, and matched it to a mean error of 0.9% of the screen.

## 4. Build with the right skill

| Skill | Use it for |
|---|---|
| `hallmark` | A new design or a new page. Not on an existing theme unless the owner names it |
| `impeccable` | Audit and polish of a theme that already exists |
| `emil-design-eng` | Details: press feedback, hover, icon swaps, transitions, corner radii |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-react` | Scroll-driven and timed motion with GSAP |
| `reanimate` | Capture the reference and compare our build with it side by side |
| `img2threejs` | A 3D model from a reference image |

Rules for the build:

1. Follow the theme contract. `components/layouts/<slug>/` holds `<Name>Hero.tsx`, `styles.css` and `tokens.css`. `lib/themes.ts` is the slug source of truth.
2. Scope every selector to `[data-theme="<slug>"]`.
3. Take every sentence from `lib/profile.ts` and every number from `lib/stats.ts`.
4. Add GSAP or Lenis only if the theme uses it. Add only the GSAP plugins the theme uses.
5. Animate `transform` and `opacity`. `clip-path` is allowed.
6. Stop WebGL and canvas work when the hero is off screen or the tab is hidden.

## 5. Compare side by side

1. Capture our theme the same way as the reference: same viewport, same trigger, same duration.
2. Put both on one sheet for each width, 1280 and 390. For a moving hero, use a filmstrip, not one frame.
3. Judge layout, type scale, image quality, density and motion timing against the reference.
4. Fix what falls short. Capture again. Repeat until the theme reaches the reference's standard.

## 6. Sweep for slop

Check the theme against the 20 signs of AI slop from the jonahwest.ai reel. Remove each sign you find. Keep one only when the owner chose it, and record that choice.

1. Arrows on every button.
2. Little dots between words (middle-dot meta strings).
3. Overused eyebrows: the small label above a heading.
4. One italic word in the headline.
5. Instrument Serif.
6. Cream backgrounds with an orange accent.
7. Sparkle icons.
8. Everything in a card.
9. The word "quiet".
10. The word "real".
11. Pulsing green status dots.
12. Blurry glows behind the hero.
13. Coloured left borders.
14. Three icon cards in a row.
15. Pills above the headline.
16. Numbered sections (01, 02, 03).
17. Made-up stats.
18. Sections that fade in on scroll.
19. Dithering.
20. Two-word sentences.

Also read section 1 of `docs/ui-guidelines.md`, which lists 20 more slop patterns.

## 7. Run the checks

All of these must pass before the PR is ready:

1. `npm run check`.
2. `npm run build`, then `HALLMARK_PUPPETEER=$HOME/Code/vendor/hallmark-tools node scripts/smoke.mjs` against the served `out/`.
3. `sloplint --render` on `components/layouts/<slug>` with 0 FAIL.
4. No horizontal overflow at 390 wide.
5. No broken images.
6. No console errors at 1280 or 390.
7. A calm `prefers-reduced-motion` version: the page rests in its revealed state, with no motion beyond opacity fades.
8. Focus lands on the new `<h1>` after "Next theme", at 1280, at 390 and with reduced motion.

The `portfolio-design-council` runs as a floor: a composite of 90 or more with no seat below 80 before the owner sees the theme. It does not decide what ships.

## 8. Take the screenshots

1. Save screenshots at 1280 and 390 wide in `.hallmark/weekly/<date>/<slug>/`.
2. Put each one next to the reference when there is one.
3. Add reduced-motion screenshots at both widths.
4. For a change to an existing theme, save before and after shots.

## 9. Send the phone preview

1. After a green build, serve `out/` on `0.0.0.0` on a free port.
2. Send the owner the link in the form `http://10.0.0.145:<port>/theme/<slug>/`, so they can open it on a phone and a laptop.
3. Send the side-by-side sheets with the link.
4. Stop the server only if you started it.

## 10. Merge after review

1. Open a PR from your own branch. Do not merge it.
2. The theme goes to `main`, and so to koushik.io, after the PR is reviewed and merged.
3. After the merge, add an entry to [What we learned](#what-we-learned) below.

## What we learned

Add one dated entry after each theme. Say what happened and what changed in the method.

- **2026-12-12.** The council score passed themes that the owner called childish. All eleven live themes scored about 90 and still looked unpolished to the owner. The council is now a floor, not the gate. The owner's yes is the gate.
- **2026-12-12.** Measuring the reference frame by frame works. The clip reveal matched the Kopp reel to a mean error of 0.9% of the screen, because we fitted the curve to measured frames and did not guess.
- **2026-12-12.** A ScrollTrigger pin moved the Reveal hero into a pin-spacer element, which blurred the focused `<h1>` 11 ms after "Next theme". A CSS sticky stage keeps the DOM still and fixes it. Check focus after every theme swap.
- **2026-12-12.** The only portrait photo (724 by 1086) is soft as a full-bleed hero at 1280 wide. A landscape photo at 2400 px or wider would fix it. The request is on hold with the owner.
- **2026-12-13.** The first Lab pass was sparser than AXON and opened on the name plus two buttons. The side-by-side caught both. The second pass made the specimen fill the screen with 150,000 points and moved the buttons into the bar.
- **2026-12-13.** Orb needed copy cuts to reach 0 sloplint FAIL. It started at 25 FAIL. The fix removed the eyebrows, the tagline, italic words in headings and row numbers, and cut the words on one screen from 222 to 89.
- **2026-12-13.** A retired theme's old URL must keep working. Next's `redirect()` exports an empty page that needs JavaScript. Each retired `/theme/<slug>/` now serves a static page with a meta refresh to `/`, so it works with JavaScript off.
- **2026-12-24.** A theme no longer waits for the owner's yes. It goes live after its PR is reviewed and merged.
- **2026-12-25.** Horizon passed its checks at 390 and 1280 and still needed a second round. The planet looked flat, it stopped halfway down at 820 by 1180, and from 1440 wide the top bar did not line up with the content. Look at 820, 1440 and 1920 too. Its top-left mark showed the employer name, which could make the page read as that company's page. A theme's mark shows the owner's first name.
- **2026-12-25.** Marble took its shader from an MIT library, so the work was licence, cost and contrast. The licence text and an asset-sources row went in with the code. Contrast was measured on real pixels, because a moving ground has no single colour. The canvas draws at 30 frames a second or fewer, stops off screen, and has a still gradient for browsers without WebGL2. Check the still gradient and reduced motion as their own screens: both needed a fix before the PR was ready.
- **2026-12-25.** A check of every live page in Playwright WebKit and Firefox at 390 and 1440 found one break: WebKit drops a video's poster when the source fails, so Orb went blank. Load checks passed on that page. Block the film, turn off WebGL, and look at what is left. Playwright WebKit is not Safari, and a real phone check is still open.
- **2026-12-28.** Datum's metric rules had to touch the real edges of the letters. Placing them from the CSS line box left them a fraction of a pixel off at some widths, because the browser snaps glyph baselines to the pixel grid. Rounding the measured baseline to whole pixels and placing each rule from it lined all four rules up with the letters at 320, 390, 820, 1440 and 1920 at DPR 1 and 2, checked from pixels. Read the tag numbers from the font file in `public/fonts`, not from memory or from career figures, and check the tags at 320 wide so they do not overlap.
- **2026-12-31.** Studio is a rendered room, drawn as numbered frames that follow the scroll. Two lessons. First, give each part the scroll length it needs to be read: an even spread over the frames gave each project 165 px. Second, a slow camera jumps about 10 px between frames. Mixing two neighbouring frames shows double edges. Move and scale the nearest frame to where the wall would be instead (`fitPoints` in `components/layouts/studio/travel.ts`). The renderer writes the corners of the screen and the sheets for every frame, and the same numbers place the live text.
- **2026-12-31.** Threshold also runs on rendered frames, but one scale and shift per frame was not enough: a door close by, the ground and the sky each move at their own speed. The camera never turns, so the fragment shader in `components/layouts/threshold/scene.ts` finds the point each pixel looks at (ground, door or sky) and reads that point from the nearest frame. The picture stays sharp and moves exactly with about 30 frames for each 20 metres. Where the door hid a point in both frames, the nearest visible point of the same surface stands in. Render a small test sequence first and build the page on it while the large one renders.
- **2027-01-01.** Line is one rendered hall, played by the scroll as 205 numbered frames, and the same belt seen from above below it. Three lessons. One unbroken camera move reads better than two scenes with a cut. Draw the nearest frame and never mix two. A belt and the parcels on it must move by the same distance, or the eye sees them slide.
