#!/usr/bin/env bash
# The Thursday-night portfolio run (docs/weekly-theme-sprints.md).
#
#   scripts/weekly/launch.sh check    Thursday 12:00. No Claude session: reads usage,
#                                     plans tonight's windows, schedules them,
#                                     and sends a macOS notification.
#   scripts/weekly/launch.sh first    First window: reel research, triage, plan, build.
#   scripts/weekly/launch.sh second   Next window: continue the build. "third" is the same.
#
# A 5-hour window starts with the first message sent after the previous window
# ends, so tonight's windows are anchored backwards from the weekly reset:
#   deadline = reset - 30 min (04:30 for a 05:00 reset)
#   second   = deadline - 5 h (23:30)
#   first    = deadline - 10 h (18:30)
# An owner brief can ask for three windows. Then first is 13:30.
# If one of the owner's own windows is still open when a run is due, the run moves
# to the moment that window ends, so it never shares the owner's window.
#
# Runs are interactive iTerm2 sessions: Claude in Chrome (Instagram), computer use
# (iPhone Mirroring) and the status line (live usage for the guard) need one.
set -euo pipefail

mode="${1:?usage: launch.sh check|first|second|third}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
state="${XDG_STATE_HOME:-$HOME/.local/state}/claude-cost"
mkdir -p "$state"
log="$state/weekly-launch.log"
plan_file="$state/thursday-plan.json"
now="${NOW:-$(date +%s)}"   # NOW is for tests
WEEK=604800
WINDOW=18000
MIN_RUN=3600   # a run shorter than an hour is not worth starting

say() { echo "$(date '+%a %d %b %H:%M') $mode: $*" >> "$log"; }
notify() { osascript -e "display notification \"$1\" with title \"Portfolio run\"" 2>/dev/null || true; }
at() { date -r "$1" '+%a %H:%M'; }

usage=$("$here/usage.sh" 2>/dev/null || echo '{}')
reset=$(printf '%s' "$usage" | jq -r '.week_resets_at // empty')
# No snapshot yet: assume Friday 05:00 local (observed 2026-11-22).
[ -z "$reset" ] && reset=$(date -v+fri -v5H -v0M -v0S +%s)
# A snapshot written before a reset still holds the old time; roll it forward.
while [ "$reset" -le "$now" ]; do reset=$((reset + WEEK)); done
deadline=$((reset - 1800))
five_end=$(printf '%s' "$usage" | jq -r '.five_resets_at // 0')
open_window=0
[ "$five_end" -gt $((now + 300)) ] && open_window=1

# Two windows a night, unless the night's owner brief has a "Windows: N" line (1 to 3).
MODES=(first second third)
brief="$repo/.hallmark/weekly/$(date -r $((deadline - 86400)) +%F)/owner-brief.md"
max_windows=2
if [ -f "$brief" ]; then
  w=$(sed -n 's/^Windows: \([1-3]\)$/\1/p' "$brief" | head -1)
  max_windows="${w:-2}"
fi
export MAX_WINDOWS=$max_windows

budget=$(printf '%s' "$usage" | python3 "$here/budget.py")
windows=$(printf '%s' "$budget" | jq -r '.windows')
bmode=$(printf '%s' "$budget" | jq -r '.mode')

launch() { # prompt file, end epoch
  local prompt_file="$1" end="$2" settings="$state/sprint-settings.json"
  jq -n --arg guard "$here/guard.sh" \
    '{hooks: {PreToolUse: [{matcher: "*", hooks: [{type: "command", command: $guard}]}]}}' > "$settings"
  local cmd
  cmd="cd $(printf %q "$repo") && THEME_SPRINT=1 SPRINT_MODE=$mode BUDGET_MODE=$bmode SPRINT_DEADLINE=$deadline SPRINT_END=$end claude --chrome --permission-mode auto --settings $(printf %q "$settings") --name portfolio-$mode-$(date +%Y%m%d) $(printf %q "Read $prompt_file and follow it exactly. Run: $mode. Budget mode: $bmode.")"
  # LAUNCH_TEST=1 opens the window with a harmless command instead of Claude.
  [ "${LAUNCH_TEST:-0}" = "1" ] && cmd="echo 'portfolio $mode launch test OK'; date | tee $(printf %q "$state/launch-test.ok")"
  say "launching until $(at "$end"), budget $bmode ($windows window(s))"
  if [ "${DRY_RUN:-0}" = "1" ]; then echo "$cmd"; return; fi
  open -ga "Google Chrome" || true
  # Open a .command file in iTerm. Opening a file needs no Automation
  # permission, so no macOS prompt can block an unattended run.
  # (AppleScript did: it timed out on the prompt on 2026-11-26.)
  local script="$state/portfolio-$mode.command"
  printf '#!/bin/zsh -l\n%s\n' "$cmd" > "$script"
  chmod 700 "$script"
  if ! open -a iTerm "$script"; then
    say "could not open iTerm"; notify "Portfolio $mode run failed to open iTerm"; return 1
  fi
}

# Schedule the given modes back to back from an epoch. Skips any that would get
# less than MIN_RUN before the deadline. Sets $runs (JSON) and $times (text).
schedule_from() {
  local t="$1" m; shift
  runs='{}'; times=''
  for m in "$@"; do
    if [ $((t + MIN_RUN)) -le "$deadline" ]; then
      "$here/schedule.sh" add-run "$m" "$t" >/dev/null
      runs=$(printf '%s' "$runs" | jq -c --arg m "$m" --argjson t "$t" '. + {($m): $t}')
      times="$times $(at "$t")"
    fi
    t=$((t + WINDOW))
  done
}

case "$mode" in
  check)
    "$here/schedule.sh" clear-runs >/dev/null
    # One window or a research-only night uses the last window before the reset.
    n=$windows; [ "$n" -lt 1 ] && n=1
    start=$((deadline - n * WINDOW))
    [ "$start" -lt "$now" ] && start=$((now + 300))
    schedule_from "$start" "${MODES[@]:0:$n}"
    cutoff=$((start - WINDOW))
    jq -n --argjson r "$runs" --argjson d "$deadline" --argjson c "$cutoff" --argjson b "$budget" \
      '{runs:$r, deadline:$d, own_window_cutoff:$c, budget:$b}' > "$plan_file"
    msg="Tonight:$times, stop $(at "$deadline"). $(printf '%s' "$budget" | jq -r '.reason'). A Claude session you start after $(at "$cutoff") delays the first window."
    say "$msg"; notify "$msg"; echo "$msg" ;;
  first|second|third)
    if [ "${LAUNCH_TEST:-0}" = "1" ]; then launch test "$now"; exit; fi
    if [ "$open_window" = "1" ]; then
      # Someone else's window is still open: move to its end, never share it.
      # The later runs move behind it.
      if [ $((five_end + MIN_RUN)) -le "$deadline" ]; then
        case "$mode" in first) i=0 ;; second) i=1 ;; third) i=2 ;; esac
        "$here/schedule.sh" clear-runs >/dev/null
        if [ "$max_windows" -gt "$i" ]; then last=$max_windows; else last=$((i + 1)); fi
        schedule_from "$five_end" "${MODES[@]:$i:$((last - i))}"
        say "a 5-hour window is open until $(at "$five_end"); moved:$times"
        notify "Portfolio $mode run moved to $(at "$five_end") (a window was still open)"
      else
        say "a window is open until $(at "$five_end"), too close to the deadline; skipped"
      fi
      exit 0
    fi
    if [ "$now" -ge $((deadline - MIN_RUN)) ]; then say "less than an hour to the deadline; skipped"; exit 0; fi
    if [ "$mode" != "first" ] && [ "$windows" -lt 1 ]; then say "week budget spent; skipped"; exit 0; fi
    end=$((now + WINDOW - 600)); [ "$end" -gt "$deadline" ] && end=$deadline
    if [ "$mode" = "first" ]; then launch "$here/prompts/thursday.md" "$end"
    else launch "$here/prompts/sprint.md" "$end"; fi ;;
  *) echo "unknown mode: $mode" >&2; exit 2 ;;
esac
