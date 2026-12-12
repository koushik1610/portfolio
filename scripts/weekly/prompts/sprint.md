# Thursday second or third window: continue the build until the deadline

You run unattended. Nobody answers questions. The full process is
`docs/weekly-theme-sprints.md`. Read it first, then `CLAUDE.md` and tonight's plan: the
newest `.hallmark/weekly/<date>/plan.md`, starting from its handoff.

This is the owner's portfolio. It must never look generic. Ship nothing that does not
pass the gate; unfinished work stays on the branch.

A PreToolUse guard (`scripts/weekly/guard.sh`) enforces the budget:
- At 93% of the week or of the 5-hour window, or when the run's time is up, it allows only
  `git` commands and writes under `.hallmark/weekly/`. Wrap up then.
- At 98%, or after the deadline 30 minutes before the weekly reset, it blocks every tool.
  Stop at once.
Never work around the guard. Never start new work after the weekly reset.

**Owner brief.** If the newest `.hallmark/weekly/<date>/` folder is dated today or yesterday
and holds `owner-brief.md`, run step 1, then resume the brief from its Status section and its
handoff. Where the two disagree, the brief wins. Finish with steps 7 and 8.

## Steps

1. Run `scripts/weekly/log-sprint.sh start`.
2. Read the plan's handoff, then `.hallmark/weekly/next-ten.md`. Finish the item in progress,
   then take the highest open item marked Do. Skip Later and Skip items, and items that need
   something from the owner. An item marked "owner approves" stops at a draft on the branch.
   If the first window did not update the plan page, do steps 2 and 3 of `thursday.md` first.
   Stop early only when no open Do item is left.
3. Work on branch `weekly/<plan date>` (create it from `main` if missing; pull it if it
   exists on origin).
4. Do the item as the plan's spec says, following
   `.hallmark/BUILD-SPEC.md` and `docs/ui-guidelines.md`. One builder subagent per theme is
   fine.
5. Verify, in order: `npm run check`, `npx tsc --noEmit`, `npm run build`, serve `out/` on
   port 4311, `npm run smoke -- --url http://localhost:4311`, and `sloplint --render` on the
   theme (0 FAIL). Look at the 1280x800, 1440 full-page and 375 screenshots yourself and
   judge them against the plan's bar, not just the linters.
6. Gate: follow "Shipping" in `docs/weekly-theme-sprints.md`.
   - Run `portfolio-design-council` on the built work. It needs a composite of **90 or more
     with no seat below 80** (the owner's floor from 2026-12-06). Run up to five fix rounds to
     reach it, and record the scores of every round. Passing it does not ship the theme.
   - Put the theme next to its named reference at 1280 and 390 wide, as the `reanimate` skill
     does, and fix what falls short.
   - Push the branch and send the owner the preview link and the side-by-side sheets.
     Never merge into `main`: the theme ships only after the owner says yes.
   - Not passed after five rounds, or out of time: commit to the branch, push the branch,
     and list the fixes in the plan.
   Then go back to step 2 for the next item.
7. Mark finished items done in `next-ten.md`, update each Status line and write the handoff: what is done, what is next, the file
   or command to start from. The plan stays local (`.hallmark/` is gitignored).
8. Run `scripts/weekly/log-sprint.sh end "<one-line summary>"`. Send a push notification if
   the tool is available: what shipped, what is on the branch, the scores. Then stop.

Commits list only the configured git user. No AI co-author trailer, no "Generated with"
footer.
