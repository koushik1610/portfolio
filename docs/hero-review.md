# Hero review: Orb, Reveal and Lab against the 10-step hero list

- Date: 2026-12-18, updated 2026-12-24
- Commit: `b061e02` (origin/main), update on `koushik1610/remove-lab-preloader`
- Task: T027, update S-P11
- Source: a reel by kopp, ["10 steps to unslop a hero"](https://www.instagram.com/p/DgqhvlxoEa1/), 2026-12-07. The steps below are paraphrased from its caption.
- Method: I served the static export and loaded `/theme/<slug>/` at 1280 by 800 and 390 by 844. I took screenshots at load and after 4.5 seconds. A script counted the distinct computed font sizes of all visible text on each page and inside the first screen. I read each theme's hero code and CSS.
- Also read: the Unslop audit of 2026-12-15 (kept with the working notes). Where its findings touch a step, the step says so.
- Screenshots: kept with the working notes, outside the repo.

## The 10 steps

1. Remove the eyebrow: no small label above the headline.
2. Declutter: keep only hero text that says who and what.
3. Change the typeface: not the font an AI tool picks by default.
4. Fix the font sizes: 3 sizes on the whole site, 4 at most.
5. Go full screen with imagery: good photos or video fill the screen.
6. Spread out the layout: title, text and button spread across the screen, not one block.
7. Keep the header simple: logo and links only.
8. Add a short preloader, so the page does not pop in. **Withdrawn by owner decision 33 (2026-12-24): no preloaders on any theme.**
9. Reveal the text after the preloader, with an easing curve.
10. Add a media switch, so a visitor can change the hero media. The author calls this a personal preference.

Bonus: the hero works as well on a phone.

## Result

| Step | Orb | Reveal | Lab |
|---|---|---|---|
| 1. No eyebrow | Pass | Pass | Pass |
| 2. Declutter | Pass | Fail | Fail |
| 3. Typeface | Fail (owner keeps the display face) | Pass | Pass |
| 4. 3 to 4 font sizes | Fail (14 sizes) | Fail (11 sizes) | Fail (10 sizes) |
| 5. Full-screen imagery | Pass | Pass | Pass |
| 6. Spread layout | Fail | Pass | Pass |
| 7. Simple header | Fail | Pass | Pass |
| 8. No preloader (decision 33) | Pass | Pass | Pass |
| 9. Text reveal with easing | Pass | Pass | Pass |
| 10. Media switch | Fail | Fail | Fail |
| Bonus: phone | Pass | Fail | Pass |

Count: Orb 4 of 10 pass, Reveal 7 of 10, Lab 6 of 10. After owner decision 33 withdraws step 8, all three pass step 8 as "no preloader"; the counts above stay as the 2026-12-18 record.

## Orb

1. **Pass.** Nothing sits above the name.
2. **Pass.** The hero has the name, one paragraph (the lede and the method, 3 sentences) and the two actions.
3. **Fail.** Display is Instrument Serif and body is Geist. Both are on the skip list in `docs/ui-guidelines.md` section 4. The owner keeps Instrument Serif (decision of 2026-12-17), so Geist is the part to fix.
   - Fix: set Orb's `--font-body` to IBM Plex Sans, which `lib/fonts.ts` already loads. Keep Instrument Serif for display.
4. **Fail.** 14 distinct sizes at 1280 (12, 13, 14, 15, 16, 21, 22, 24, 30, 36, 38.4, 51.2, 76.8 and 102.4 px). The first screen alone uses 3, which passes.
   - Fix: four size tokens for the whole page: display (the name and the contact line), section (h2, figures), title (h3), and body (all running text, labels, nav and buttons). Point every `font-size` in `styles.css` at one of the four.
5. **Pass** on the step: the film fills the screen. Unslop item 1 still stands: the film shows glowing grids and light streaks, not the work or the owner. That is an owner decision and is out of scope here.
6. **Fail.** Name, paragraph and actions sit in one centered column (also Unslop item 3).
   - Fix: set the name large at the lower left. Put the paragraph under it on the left and the actions at the lower right. Lay a calm paper scrim under the lower part of the hero so the text sits on calm space (Unslop item 2). Phones keep one left-aligned column at the bottom.
7. **Fail.** The header has the wordmark with a registered mark, 3 links, 2 site controls and a filled "View Work" button.
   - Fix: delete the "View Work" button (the "Work" link already goes there) and the registered mark. This also removes the second filled button (Unslop item 4) and the fake brand detail (Unslop item 6).
8. **Pass (updated 2026-12-24).** The 2026-12-18 fix added a short paper curtain that lifted off the hero. Owner decision 33 withdraws preloaders, so the curtain is removed from `components/layouts/orb/styles.css`; the film and the words are on the first frame and the words rise once on load. Reduced motion still gets the still and no movement.
9. **Pass.** The words of the name rise from a mask, then the paragraph and actions fade up, all ease-out.
10. **Fail.** No way to change or stop the film. A looping film with no pause control also fails WCAG 2.2.2 (Pause, Stop, Hide).
    - Fix: one small control on the hero that switches between the film and the still poster. The still is the default under reduced motion.

Bonus: **Pass.** The 390 hero reads well and fits one screen.

## Reveal

1. **Pass.** Nothing sits above the name.
2. **Fail.** The first screen has 4 text blocks before any action: the name, the lede, a "Scroll" cue and the figure with its context sentence (sloplint also flags this). The "Scroll" cue says nothing.
   - Fix: delete the "Scroll" cue. Keep the figure: it is the proof.
3. **Pass.** Familjen Grotesk is on the "some personality" list.
4. **Fail.** 11 distinct sizes at 1280, 5 in the first screen alone.
   - Fix: four size tokens (display, section, title, body). Set the hero figure in the body size at a heavier weight, not at its own size.
5. **Pass.** The graded photo of the owner fills the screen, with the name set between background and subject.
6. **Pass.** Name across the top, lede at the lower left, figure at the lower right.
7. **Pass.** Monogram, 4 section links and 2 site controls, all plain links.
8. **Pass (updated 2026-12-24).** The name built letter by letter on black, then a slit opened into the photo; that was the preloader. Owner decision 33 withdraws preloaders, so the entrance is removed from `components/layouts/reveal/motion.ts`. The photograph, name, lede and figure are in place on the first frame; the scroll stage stays.
9. **Pass.** The lede and figure rise after the photo opens, on an expo-out curve.
10. **Fail.** No media switch.
    - Fix (optional, the author calls it taste): a control that swaps the graded colour photo for a black-and-white grade of the same photo. Real photo of the owner only. Needs the owner's yes.

Bonus: **Fail.** At 390 the first screen shows no action: Email me and Résumé are below the fold. `docs/ui-guidelines.md` section 9 asks for one obvious action on the first screen.
   - Fix: show the Email me link in the phone header, as Lab does.

## Lab

1. **Pass.** The `[now]` label sits above the lede, not above the name.
2. **Fail.** Four notes ride with the name: `[now]`, `[scope]`, `[rule]` and `[open to]`. The rule and the availability do not say who or what in the first screen, and at 1280 they run over the bright edge of the specimen ring, where letters drop out (Unslop item 2).
   - Fix: keep `[now]` and `[scope]` in the hero. Move `[rule]` and `[open to]` to the section after the hero.
3. **Pass.** IBM Plex Sans light for the name, Plex Mono for the notes (on the technical list).
4. **Fail.** 10 distinct sizes at 1280. The first screen alone uses 2.
   - Fix: four size tokens across the page, as for the others.
5. **Pass.** The specimen fills the screen. Unslop item 3 calls an abstract particle cloud slop, but the owner approved this hero on 2026-12-13.
6. **Pass.** Name at the upper left, notes at the upper right, specimen in the middle.
7. **Pass.** Monogram, 4 section links, Email me, Résumé and 2 site controls, all plain links. It is the busiest of the three headers. Dropping Résumé from the header would make it simpler.
8. **Pass (updated 2026-12-24).** Lab has no preloader. The 2026-12-18 review read the staggered `lb-rise` reveal as one, but the notes and specimen are on the first frame and the copy rises once from 280 ms. The proposed fade from black is dropped under owner decision 33, and `lb-rise` stays unchanged.
9. **Pass.** Name and notes rise in order, ease-out, 90 ms apart.
10. **Fail.** No media switch.
    - Fix (optional): a control to pause the specimen's turn, which also serves people who find constant motion hard.

Bonus: **Pass.** At 390 the name, lede, Email me and the ring fit the first screen.

## Not decided here

- Preloaders are decided: owner decision 33 (2026-12-24) says no preloaders on any theme. Orb's curtain is removed, Reveal's letter-build entrance is removed, Lab and Hours have none, and the rule is in `docs/ui-guidelines.md` section 6.
- Step 10 is the author's own taste. Orb's version also fixes an accessibility gap, so it is worth building. The Reveal and Lab versions are optional.
