# Thursday first window: watch the reels, update the plan page, then do the top ten

You run unattended. Nobody answers questions. When a step needs a decision only the
owner can make, write it under "Questions for the owner" in the plan and continue.
The full process is `docs/weekly-theme-sprints.md`. Read it first, then `CLAUDE.md`,
`docs/ui-guidelines.md`, `lib/themes.ts` and `.hallmark/BUILD-SPEC.md`.

This is the owner's portfolio. It must never look generic. Doing nothing new is a valid
outcome only when no option clears the bar. When options do clear it, use the whole night.

A PreToolUse guard (`scripts/weekly/guard.sh`) watches usage. If a tool call comes back
with "SPRINT GUARD", write the handoff, commit what is safe on the branch, and stop.

**Owner brief.** If the newest `.hallmark/weekly/<date>/` folder is dated today or yesterday
and holds `owner-brief.md`, the owner has set tonight's work. Do step 1, then follow the brief
instead of steps 2 to 5. Where the two disagree, the brief wins. The guard always applies.
Before you stop, write the handoff and run `scripts/weekly/log-sprint.sh end "<summary>"`.

## 1. Budget and carry-over (5 minutes)

1. Run `scripts/weekly/log-sprint.sh start` and `scripts/weekly/usage.sh --human`.
2. Read `~/.local/state/claude-cost/thursday-plan.json`: tonight's windows, the deadline,
   and the budget (`mode` is `build` or `research`).
3. Read `.hallmark/weekly/next-ten.md` (the ranked list, with the owner's choices) and the
   newest `.hallmark/weekly/<date>/plan.md` (the last handoff).

## 2. Watch the reels (about 45 minutes)

Read `IG_SAVED_URL` from `~/.config/portfolio-weekly/config.env` and the shortcodes
already analysed from `.hallmark/weekly/seen.json` (create it if missing).

Instagram is read-only for this run. Never like, save, follow, comment, share, message or
change a setting. Only watch, read and take notes.

- Budget mode `build`: use Claude in Chrome.
- Budget mode `research`: use computer use with the iPhone Mirroring app. If computer use
  is unavailable here, use Chrome and say so in the plan.

**a. Saved reels.** Open the Portfolio/UI collection. Watch every reel that is not in
`seen.json`: 12 or more frames spread across the video, and the caption. Refresh the like
counts of the others.

**b. New reels (the owner asked for this on 2026-12-06).** Scroll Instagram for reels the
owner has not saved that are relevant to portfolio theme work: the hashtag pages
(`#portfoliowebsite`, `#portfoliodesign`, `#webdesign`, `#creativewebsite`, `#awwwards`,
`#webdesigninspiration`, `#uidesign`, `#threejs`, `#webgl`, `#gsap`), the Reels tab,
Explore, and the related reels and accounts of strong finds. Prefer reels that show a real
site in motion: a hero mechanic, an interaction, a layout. Skip tool promos, talking heads,
AI-generated imagery and template sales. Stop at 10 relevant new reels or 15 minutes,
whichever comes first.

For each reel you keep: read the caption and any linked site or template list; note the hero mechanic, the motion, the type, the
colour, the layout below the hero and the link. If it links a live site, open it and look
at the real thing. Add every reel you looked at to `seen.json` under today's date, with
`"source": "saved"` or `"source": "explore"`.

## 3. Update the plan page (about 30 minutes)

The owner's private "Portfolio plan" page shows the ranked top ten. Its source is
`.hallmark/weekly/plan-page/`. Read `.hallmark/weekly/plan-page/README.md` for its address and steps.

1. Rank the next ten again: the items still open in `next-ten.md`, plus ideas from tonight's
   reels that clear the bar below. Keep the owner's Do, Later and Skip choices. Remove what
   is live. Rank by how much the item helps a hiring manager remember the owner, then by cost.
2. Make a quick sketch for each new theme idea, with the owner's real photo.
3. Update the data in `build.py`, run it, look at 1280 and 390 wide, then publish to the same
   page. Keep the wording plain and short.
4. Write the same list to `.hallmark/weekly/next-ten.md` and add the reels to `seen.json`.

This step always finishes before any building. If publishing fails, write the reason in the
plan and continue.

The bar. An option goes ahead only if it clears every line:
1. **It stands out.** A hiring manager would remember it after closing the tab. It is not
   a template layout with new colours, and not a trend anyone could copy in an afternoon.
2. **It shows the owner's work best.** The signature object carries real content (projects,
   decisions, the baseline figures), not decoration. The swap test fails: it would not
   work for another person's career.
3. **It is genuinely different** from every live and retired theme: a different hero
   mechanic, signature object and layout, not a variation on one. A redo must be different
   from what the theme is now and from every other theme.
4. **It is honest.** Only real images of the owner (`PORTRAITS.photo`, `PORTRAITS.cutout`,
   crops of them). No generated faces, stock images, invented metrics or fake system chrome.
5. **It fits the hours left.** Judge it against all the time left tonight in both windows
   (from `thursday-plan.json`), not against one window. If it cannot reach the gate
   tonight, it may still start: build to a clean checkpoint and leave it on the branch with
   a handoff, so next Thursday finishes it.

## 4. Write tonight's plan

Write `.hallmark/weekly/<YYYY-MM-DD>/plan.md`: the budget and windows, what the new reels gave,
which of the ten fit tonight, the work split across the windows, a build spec for each new
theme (format: `.hallmark/BUILD-SPEC-2026-11-20.md`), questions for the owner, and a Status
line per item. In budget mode `research`, stop here.

## 5. Do the top ten, in order, while tokens last

Start at the highest open item marked Do in `next-ten.md`. Skip Later and Skip items, and
items that need something from the owner. An item marked "owner approves" stops at a draft on
the branch. Follow `scripts/weekly/prompts/sprint.md` from its step 3 on branch
`weekly/<plan date>`. Finish one item before the next, and mark it done in `next-ten.md`.

The guard decides when tokens are spent. Do not stop early while the list has items and the
guard allows work. Before the window ends (the guard allows only git and the handoff from 93%
or when the window is over), write the handoff in the plan: what is done, what is next, the
file or command to start from. Then run `scripts/weekly/log-sprint.sh end "<one-line summary>"`
and stop. The second window continues from the handoff.
