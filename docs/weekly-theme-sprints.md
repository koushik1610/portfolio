# Thursday-night portfolio run

Every Thursday night starts by watching the owner's saved Instagram reels and updating the
private "Portfolio plan" page: the suggested next themes and a ranked top ten. Then, for as
long as the week's Claude tokens allow, the run does the top ten in order (owner, 2026-12-09).
Everything happens on Thursday night, so the
rest of the week's usage stays free for other work. This file is the process;
`scripts/weekly/` is the machinery. Set up 2026-11-22.

## Timing

The weekly usage limit resets on **Friday at 05:00 local time** (read from the status line on
2026-11-22). A 5-hour window starts with the first message sent after the previous window
ends, so its position depends on use. The run anchors its two windows backwards from the
weekly reset:

| Time | What happens |
|---|---|
| Thursday 12:00 | **Check** (no Claude session). Reads usage, works out tonight's windows and how many the week can afford, schedules them, and sends a macOS notification with the times |
| Thursday 18:30 | **First window** (5 hours): watch the reels, update the plan page, then start the top ten |
| Thursday 23:30 | **Second window** (5 hours): continue down the top ten from the handoff, check, and send what passes to the owner |
| Friday 04:30 | Deadline, 30 minutes before the reset. Every tool is blocked from here |

The times above are for a 05:00 reset. They move with the reset time the status line reports.

**The owner's own sessions.** A Claude session started after 13:30 on Thursday keeps its
5-hour window open past 18:30. The 12:00 notification names this cut-off. If a window is
still open when a run is due, the run moves itself to the moment that window ends, and the
second run moves 5 hours after that. A run is skipped if less than an hour would remain
before the deadline.

**A thin week.** If the week can afford only one window, the check schedules just the last
one (23:30). If it can afford none, that run reviews the reels and writes the plan only, and
the next Thursday builds it.

## The quality bar

The portfolio must never look generic. Doing nothing new is a valid outcome only when no option
clears the bar; when options do, the run uses the whole night. Every Thursday, each option (a
new theme, a redo of a live theme, an upgrade, retiring a weak one, or nothing) goes ahead only
if it clears all of these:

1. **It stands out.** A hiring manager would remember it after closing the tab. Not a template
   layout with new colours, not a trend anyone could copy in an afternoon.
2. **It shows the owner's work best.** The signature object carries real content (projects,
   decisions, the baseline figures), not decoration. It fails the swap test: it would not
   work for another person's career.
3. **It is genuinely different** from every live and retired theme: a different hero
   mechanic, signature object and layout.
4. **It is honest.** Only real images of the owner (the photo, the cutout, crops of them). No
   generated faces, stock images, invented metrics or fake system chrome.
5. **It fits the hours left.** It is judged against all the time left in both windows. If it
   cannot reach the gate tonight, it is built to a clean checkpoint on the branch and next
   Thursday finishes it.

The options that clear the bar become the ranked top ten in `.hallmark/weekly/next-ten.md`,
which the plan page shows. The owner can mark an item Do, Later or Skip. The runs work down
the Do items. The owner's taste is person-led, animated, interactive heroes, each a different
idea. Retiring a theme is always the owner's call.

## Research

1. **Saved reels.** Every reel in the Portfolio/UI collection not yet in `seen.json`.
2. **New reels** (owner, 2026-12-06). Scroll hashtag pages (`#portfoliowebsite`,
   `#portfoliodesign`, `#webdesign`, `#creativewebsite`, `#awwwards`, `#threejs`, `#gsap` and
   similar), the Reels tab, Explore, and related reels of strong finds. Keep reels that show a
   real site in motion; skip tool promos, talking heads, AI imagery and template sales. Stop at
   10 relevant reels or 15 minutes.
3. **Read-only.** The run never likes, saves, follows, comments, shares or messages.

## Owner brief

To set a night's work by hand, put `owner-brief.md` in `.hallmark/weekly/<Thursday's date>/`
(local, never committed). Every window then follows it instead of researching and triaging.
A line `Windows: 3` in the brief adds a third window before the usual two (13:30 for a 05:00
reset).
The usage guard still applies.

## Budget rules

1. **Never past 100%.** Windows are planned up to 95% of the week. At 93% of the week or of the
   5-hour window a run may only commit and write its handoff. At 98% every tool is blocked.
2. **Never after the reset.** Each run has a fixed deadline 30 minutes before the weekly reset.
   After it every tool is blocked, even though usage reads 0% again.
3. **Cost per window is learned.** `budget.py` assumes 15% of the week per window until three
   runs are logged, then uses the median of the logged costs.

## How a run is started

`launchd` runs `scripts/weekly/launch.sh`. The check is a plain script. The two windows open a
new iTerm2 window with an interactive Claude Code session:

```
THEME_SPRINT=1 SPRINT_MODE=<first|second> SPRINT_DEADLINE=<epoch> SPRINT_END=<epoch> \
  claude --chrome --permission-mode auto --settings <guard settings> \
  "Read scripts/weekly/prompts/<thursday|sprint>.md and follow it exactly."
```

It is interactive on purpose. Claude in Chrome (Instagram on the web), computer use (iPhone
Mirroring) and the status line (live usage for the guard) do not work with `claude -p`.

Requirements: the Mac is awake and logged in on Thursday night (launchd runs a missed job at
the next wake), Chrome is signed in with the Claude extension, iTerm2 is installed, and iPhone
Mirroring is paired for research-only nights. The session opens as a `.command` file in
iTerm2, so no macOS Automation permission is needed. (The first run, on 2026-11-26, used
AppleScript and timed out on that permission prompt.) To test the launch without Claude:
`LAUNCH_TEST=1 scripts/weekly/launch.sh first`.

## The pieces

| File | Role |
|---|---|
| `scripts/weekly/usage.sh` | Reads `~/.local/state/claude-cost/usage.json`, which the status line writes: weekly and 5-hour percent used and reset times |
| `scripts/weekly/budget.py` | How many of tonight's windows the week can afford, and the mode (`build` or `research`) |
| `scripts/weekly/launch.sh` | `check`, `first` and `second`: plans the windows, moves a run off an open window, opens the session |
| `scripts/weekly/guard.sh` | PreToolUse hook for these runs only (`THEME_SPRINT=1`): enforces the budget rules |
| `scripts/weekly/schedule.sh` | Installs the Thursday 12:00 job and the one-off window runs |
| `scripts/weekly/log-sprint.sh` | Records usage at the start and end of a run, so the cost per window is learned |
| `scripts/weekly/prompts/thursday.md` | First window: reels, plan page, then the top ten |
| `scripts/weekly/prompts/sprint.md` | Second window: continue down the top ten: verify, compare, send for the owner's yes, next item |

Local, never committed:
- `~/.config/portfolio-weekly/config.env`: `IG_SAVED_URL`, the saved collection's URL.
- `.hallmark/weekly/<date>/plan.md`: the week's triage, plan and handoffs.
- `.hallmark/weekly/next-ten.md`: the ranked top ten and the owner's choices.
- `.hallmark/weekly/plan-page/`: the source of the plan page.
- `.hallmark/weekly/seen.json`: reels already analysed.
- `~/.local/state/claude-cost/`: usage snapshot, `thursday-plan.json`, run log, launch log.

## Shipping

Set by the owner on 2026-12-12, after all eleven live themes passed the council at about 90
and the owner still found them unpolished. The council score no longer decides what ships.
The owner does.

Runs work on the branch `weekly/<plan date>`. A theme goes to `main` (and so to koushik.io)
only when it clears all four parts below, in order. Anything that does not clear them stays on
the branch with its fix list in the week's plan.

### 1. The checks (every theme, every time)

1. `npm run check` passes.
2. `npm run build`, then `scripts/smoke.mjs` against the served `out/` passes for the theme
   (`npm run smoke -- --url http://localhost:4311 <slug>`).
3. `sloplint --render` on `components/layouts/<slug>` reports 0 FAIL.
4. No horizontal overflow at 390 wide (and at 375, which the smoke test covers).
5. No broken images: every `<img>` and CSS background loads.
6. No console errors at 1280 or 390.
7. A calm `prefers-reduced-motion` version: the page rests in its revealed state, with no
   motion beyond opacity fades.

### 2. The council is a floor

`portfolio-design-council` still runs on every theme. A theme needs a composite of 90 or more
with no seat below 80 (the owner's floor from 2026-12-06) before the owner sees it. A run gets
up to five fix rounds to reach it, and the scores of every round are recorded. Passing the
council does not ship a theme: it only lets the theme go to the owner.

### 3. Side by side with the reference

Every theme names one reference in its plan: a live site, a reel or a design, with its source
and licence from `docs/asset-sources.md`. A theme with no named reference does not ship.

1. Capture the reference and the theme the way the `reanimate` skill does: same viewport,
   same trigger, same duration.
2. Take screenshots of both at 1280 and 390 wide, and put them next to each other on one sheet
   for each width. For a moving hero, use a filmstrip of the motion, not one frame.
3. Judge the theme against the reference for layout, type scale, image quality and motion
   timing. Fix what falls short and capture again.
4. Keep the sheets in `.hallmark/weekly/<plan date>/<slug>/` (local, never committed).

The reference shows the standard to reach. It is never copied: reference-only sources
(MotionSites, Aceternity, Originkit, Shadertoy under its default licence) give no code and no
prompt text to the repo.

### 4. The owner's yes

1. Push the branch and send the owner a preview link to the theme
   (`/theme/<slug>/` on a preview build of the branch, never on koushik.io).
2. Send the side-by-side sheets with the link.
3. The theme goes to `main` only after the owner says yes. No answer means no.
   A run never merges a theme on its own.

No preview host exists yet: `.github/workflows/deploy.yml` builds only `main`, for GitHub
Pages. Until the owner picks one, a theme cannot get a preview link, so it cannot ship.

## Operating it

```
scripts/weekly/schedule.sh install       # once: the Thursday 12:00 check
scripts/weekly/schedule.sh list          # the check and tonight's pending runs
scripts/weekly/usage.sh --human          # where the week stands
scripts/weekly/launch.sh check           # plan tonight's windows now
scripts/weekly/schedule.sh clear-runs    # cancel tonight's runs
scripts/weekly/schedule.sh uninstall     # stop everything
```

Logs: `~/.local/state/claude-cost/weekly-launch.log` and the `.out`/`.err` files beside it.
