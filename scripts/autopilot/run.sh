#!/usr/bin/env bash
# Autopilot: runs the feature workflow from docs/scope/scope.md unattended, one feature at a time.
# Per feature: /architect (opus, only if the spec box is open) → /develop → /check verify → /check review → /test → /sync (sonnet),
# then lint, build and tests must pass before the next feature starts. Each step is a fresh headless Claude session.
#
#   scripts/autopilot/run.sh                 # features 13 to 25
#   scripts/autopilot/run.sh --from 15 --to 18
#   scripts/autopilot/run.sh --dry-run       # print the plan, run nothing
#
# It tries hard not to stop. Small trouble is retried or fixed; trouble that does not stop the next feature
# is written to .autopilot/needs-you.md and the run carries on. It stops only when going on would build on
# something broken (see "Hard stops" below). Resumable: finished steps live in .autopilot/progress.
# Logs: .autopilot/run.log (timeline) and .autopilot/logs/<feature>-<step>.jsonl (one per session).
set -uo pipefail

FROM=13
TO=25
DRY_RUN=0
ARCH_MODEL=${ARCH_MODEL:-opus}
BUILD_MODEL=${BUILD_MODEL:-sonnet}
LIMIT_WAIT=${LIMIT_WAIT:-1800}     # seconds to wait when a usage limit is hit
LIMIT_TRIES=${LIMIT_TRIES:-24}     # 24 waits of 30 minutes = 12 hours
FIX_PASSES=${FIX_PASSES:-2}        # /debug passes after a failing gate (lint, build, tests)
CHECK_FIX_PASSES=${CHECK_FIX_PASSES:-1}  # /debug passes after a failing verify or review; what stays open is noted
# Plugins and claude.ai connectors these steps never use. Each one adds tools and text to every turn of every
# session, so autopilot sessions start without them. Figma and Claude in Chrome stay.
PLUGINS_OFF=${PLUGINS_OFF:-"vercel@claude-plugins-official skill-creator@claude-plugins-official everyaisle-design@synced product-hunt-prospecting@synced prospect-research@synced icp-description@synced azouzi-design-context@synced hiring-signal-prospecting@synced my-skill-creator@synced ahmed-voice@synced paper-desktop@synced design@synced cowork-plugin-management@synced"}
DEVELOP_RUNS=${DEVELOP_RUNS:-6}    # /develop sessions per feature, as long as each one makes progress

while [ $# -gt 0 ]; do
  case $1 in
    --from) FROM=$2; shift 2 ;;
    --to) TO=$2; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

ROOT=$(git rev-parse --show-toplevel) || exit 1
cd "$ROOT" || exit 1
STATE_DIR=$ROOT/.autopilot
mkdir -p "$STATE_DIR/logs" "$STATE_DIR/bin"

# Run from a copy in .autopilot/bin, so switching branches can never change or remove the running script,
# and keep the Mac awake for the whole run.
if [ "$DRY_RUN" = 0 ] && [ -z "${AUTOPILOT_AWAKE:-}" ]; then
  here=$(cd "$(dirname "$0")" && pwd)
  cp "$here/run.sh" "$here/rules.md" "$STATE_DIR/bin/"
  AUTOPILOT_AWAKE=1 exec caffeinate -is bash "$STATE_DIR/bin/run.sh" --from "$FROM" --to "$TO"
fi

SCOPE=docs/scope/scope.md
RULES=$STATE_DIR/bin/rules.md
[ -f "$RULES" ] || RULES=$(cd "$(dirname "$0")" && pwd)/rules.md
LOG_DIR=$STATE_DIR/logs
PROGRESS=$STATE_DIR/progress
NEEDS_YOU=$STATE_DIR/needs-you.md
touch "$PROGRESS"

say() { printf '[%s] %s\n' "$(date +%H:%M:%S)" "$*" | tee -a "$STATE_DIR/run.log"; }
notify() { osascript -e "display notification \"$2\" with title \"$1\"" >/dev/null 2>&1; }

# Hard stop: going on would build the next feature on something broken.
stop() {
  say "STOPPED: $*"
  [ -s "$NEEDS_YOU" ] && say "Also waiting for you: $NEEDS_YOU"
  notify "Stint autopilot stopped" "$*"
  exit 1
}

# Soft problem: write it down for later and keep going.
note() { # n step reason
  printf -- '- [ ] **%s %s** (%s): %s\n' "$1" "$(feature_title "$1")" "$2" "$3" >> "$NEEDS_YOU"
  say "  noted for you, carrying on: $3"
}

# --- scope parsing -----------------------------------------------------------

table_status() { awk -F'|' -v n="$1" '$2 ~ "^ *"n" *$" { gsub(/ /, "", $5); print $5; exit }' "$SCOPE"; }

section() {
  awk -v n="$1" '
    $0 ~ "^### "n"\\. " { on = 1; print; next }
    on && /^##/ { exit }
    on { print }' "$SCOPE"
}

feature_title() { section "$1" | head -1 | sed -E 's/^### [0-9]+\. //; s/ · .*$//'; }
feature_name() { feature_title "$1" | tr '[:upper:]' '[:lower:]'; }
slug() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/&/ /g; s/[^a-z0-9]+/-/g; s/^-+//; s/-+$//'; }
spec_open() { section "$1" | grep -qE '^- \[ \] .*\(spec\)'; }
build_ticked() { section "$1" | grep -qE '^- \[x\] Build it'; }
ticked_count() { section "$1" | grep -cE '^ *- \[x\]'; }

# Branch name: the spec folder's slug when the spec exists (feat/create-menu-grid), else the feature name's.
feature_branch() {
  local spec
  spec=$(section "$1" | grep -oE 'specs/[0-9]{4}-[a-z0-9-]+' | head -1 | sed -E 's#specs/[0-9]{4}-##')
  if [ -n "$spec" ]; then echo "feat/$spec"; else echo "feat/$(slug "$(feature_name "$1")")"; fi
}

# --- progress ----------------------------------------------------------------

is_done() { grep -qx "$1 $2" "$PROGRESS"; }
mark_done() { echo "$1 $2" >> "$PROGRESS"; }

commit_leftovers() { # message
  [ -z "$(git status --porcelain)" ] && return 0
  git add -A && git commit -q --no-verify -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>" \
    && say "  committed leftover files: $1"
}

# --- one Claude session ----------------------------------------------------------

# Runs one headless session and sets STATUS to its AUTOPILOT line.
# Silently retries a usage limit (waits) and a crash or a missing status line (once).
plugin_settings() {
  local p list=""
  for p in $PLUGINS_OFF; do list="$list${list:+,}\"$p\":false"; done
  printf '{"enabledPlugins":{%s}}' "$list"
}
SETTINGS=$(plugin_settings)

# Seconds until the reset time a usage limit message names ("resets 8:50pm"), plus 5 minutes; else LIMIT_WAIT.
limit_wait() { # log files...
  local t h m ap target now
  t=$(grep -ohE 'resets [0-9]{1,2}(:[0-9]{2})?(am|pm)' "$@" | tail -1 | sed 's/resets //')
  [ -z "$t" ] && { echo "$LIMIT_WAIT"; return; }
  h=$(printf '%s' "$t" | sed -E 's/^([0-9]+).*/\1/'); m=$(printf '%s' "$t" | sed -nE 's/^[0-9]+:([0-9]{2}).*/\1/p')
  ap=$(printf '%s' "$t" | grep -oE '(am|pm)$'); m=${m:-00}
  h=$((10#$h % 12)); [ "$ap" = pm ] && h=$((h + 12))
  target=$(date -j -f '%H:%M:%S' "$h:$m:00" +%s 2>/dev/null) || { echo "$LIMIT_WAIT"; return; }
  now=$(date +%s); [ "$target" -le "$now" ] && target=$((target + 86400))
  echo $((target - now + 300))
}

STATUS=""
run_claude() { # label model prompt [chrome]: Claude in Chrome loads only when the step drives the app
  local label=$1 model=$2 prompt=$3 chrome=${4:-} limits=0 crashes=0 wait
  local log="$LOG_DIR/$label.jsonl" result
  while :; do
    say "→ $label on $model: $prompt"
    ENABLE_CLAUDEAI_MCP_SERVERS=false claude -p "$prompt" \
      --model "$model" \
      --permission-mode bypassPermissions \
      --append-system-prompt "$(cat "$RULES")" \
      --settings "$SETTINGS" \
      ${chrome:+--chrome} \
      --output-format stream-json --verbose \
      >"$log" 2>"$log.err"
    result=$(jq -rR 'fromjson? | select(.type == "result") | .result // ""' "$log")
    STATUS=$(printf '%s\n' "$result" | grep -E '^AUTOPILOT: ' | tail -1)
    [ -n "$STATUS" ] && { say "  $STATUS"; return 0; }

    if grep -qiE 'usage limit|rate limit|overloaded|limit reached|429' "$log" "$log.err"; then
      limits=$((limits + 1))
      [ "$limits" -gt "$LIMIT_TRIES" ] && stop "$label hit a usage limit $LIMIT_TRIES times in a row"
      wait=$(limit_wait "$log" "$log.err")
      say "  usage limit, waiting $((wait / 60)) minutes for it to reset ($limits of $LIMIT_TRIES)"
      sleep "$wait"
      continue
    fi
    crashes=$((crashes + 1))
    if [ "$crashes" -le 2 ]; then
      say "  ended without a status line, retrying in a minute ($crashes of 2)"
      sleep 60
      prompt="$prompt (an earlier session of this step was cut off: carry on from what is already in the repo)"
      continue
    fi
    STATUS="AUTOPILOT: BLOCKED the session ended without a status line three times (see $log)"
    say "  $STATUS"
    return 0
  done
}

reason() { printf '%s' "$STATUS" | sed -E 's/^AUTOPILOT: [A-Z_]+ ?//'; }

# --- the steps -------------------------------------------------------------------

# /architect: a feature without a spec can't be built, so this one is a hard stop after a retry.
architect() { # n name
  local n=$1 name=$2 try
  is_done "$n" architect && return 0
  for try in 1 2; do
    run_claude "$n-architect-$try" "$ARCH_MODEL" "/architect $name"
    case $STATUS in "AUTOPILOT: OK"*) break ;; esac
    [ "$try" = 2 ] && stop "feature $n ($name): /architect could not write the spec: $(reason)"
  done
  commit_leftovers "$(feature_title "$n"): spec"
  mark_done "$n" architect
}

# /develop: keeps resuming while each session ticks more milestones; stops only when it makes no progress twice.
develop() { # n name
  local n=$1 name=$2 run before stalls=0
  is_done "$n" develop && return 0
  for run in $(seq 1 "$DEVELOP_RUNS"); do
    before=$(ticked_count "$n")
    run_claude "$n-develop-$run" "$BUILD_MODEL" "/develop $name"
    commit_leftovers "$(feature_title "$n"): work in progress"
    case $STATUS in
      "AUTOPILOT: NEEDS_ARCHITECT"*)
        is_done "$n" architect && stop "feature $n ($name): /develop still wants a decision after /architect ran: $(reason)"
        architect "$n" "$name"
        continue ;;
    esac
    build_ticked "$n" && { mark_done "$n" develop; return 0; }
    if [ "$(ticked_count "$n")" -gt "$before" ]; then stalls=0; else stalls=$((stalls + 1)); fi
    [ "$stalls" -ge 2 ] && stop "feature $n ($name): /develop made no progress in two sessions in a row: $(reason)"
    say "  not finished yet, resuming /develop"
  done
  stop "feature $n ($name): /develop is still not finished after $DEVELOP_RUNS sessions"
}

# /check verify and /check review: failures get up to CHECK_FIX_PASSES /debug passes, and the check after a fix
# looks again only at what failed, not the whole feature. Whatever is still open
# afterwards, or a check that could not run at all (say Chrome was closed), is noted and the run goes on.
check() { # n name verify|review
  local n=$1 name=$2 kind=$3 pass=0 blocked=0 chrome="" prompt
  is_done "$n" "$kind" && return 0
  [ "$kind" = verify ] && chrome=1
  prompt="/check $kind $name"
  while :; do
    run_claude "$n-$kind-$pass" "$BUILD_MODEL" "$prompt" "$chrome"
    commit_leftovers "$(feature_title "$n"): $kind notes"
    case $STATUS in
      "AUTOPILOT: OK"*) break ;;
      "AUTOPILOT: NEEDS_FIX"*)
        if [ "$pass" -ge "$CHECK_FIX_PASSES" ]; then
          note "$n" "$kind" "still open after $CHECK_FIX_PASSES fix pass(es): $(reason) (log $LOG_DIR/$n-$kind-$pass.jsonl)"
          break
        fi
        pass=$((pass + 1))
        run_claude "$n-$kind-fix-$pass" "$BUILD_MODEL" "/debug Fix what the last \`/check $kind\` for $name reported (its newest report is under docs/specs or docs/reviews): $(reason)" "$chrome"
        commit_leftovers "$(feature_title "$n"): fixes from $kind"
        prompt="/check $kind $name (a recheck after a fix: look again only at the items the newest $kind report marks failing or must fix, and keep everything else that report already passed)" ;;
      *)
        if [ "$blocked" = 1 ]; then
          note "$n" "$kind" "could not run: $(reason) (log $LOG_DIR/$n-$kind-$pass.jsonl)"
          break
        fi
        blocked=1
        say "  $kind could not run, trying again in 2 minutes"
        sleep 120 ;;
    esac
  done
  mark_done "$n" "$kind"
}

# /test and /sync: retried once, then noted; neither should hold up the next feature.
soft_step() { # n name key prompt
  local n=$1 name=$2 key=$3 prompt=$4 try
  is_done "$n" "$key" && return 0
  for try in 1 2; do
    run_claude "$n-$key-$try" "$BUILD_MODEL" "$prompt"
    commit_leftovers "$(feature_title "$n"): files left after $key"
    case $STATUS in "AUTOPILOT: OK"*) mark_done "$n" "$key"; return 0 ;; esac
  done
  note "$n" "$key" "$(reason) (log $LOG_DIR/$n-$key-2.jsonl)"
  mark_done "$n" "$key"
}

# Lint, build and tests: run twice before calling it a failure (flaky tests), then up to FIX_PASSES /debug
# passes. Still broken after that is a hard stop: the next feature would be built on a broken app.
gate() { # n name
  local n=$1 name=$2 pass=0 log="$LOG_DIR/$1-gate.log"
  is_done "$n" gate && return 0
  while :; do
    say "→ $n gate: lint, build, tests"
    if (npm run lint && npm run build && npm test) >"$log" 2>&1 \
       || (say "  failed once, running it again"; npm run lint && npm run build && npm test) >"$log" 2>&1; then
      mark_done "$n" gate
      return 0
    fi
    [ "$pass" -ge "$FIX_PASSES" ] && stop "feature $n ($name): lint, build or tests still fail after $FIX_PASSES fix passes (see $log)"
    pass=$((pass + 1))
    run_claude "$n-gate-fix-$pass" "$BUILD_MODEL" "/debug \`npm run lint && npm run build && npm test\` fails on this branch. The output is in $log. Make all three pass without weakening or skipping tests."
    commit_leftovers "$(feature_title "$n"): lint, build and tests pass again"
  done
}

# --- main ----------------------------------------------------------------------

say "Autopilot: features $FROM to $TO"
for n in $(seq "$FROM" "$TO"); do
  status=$(table_status "$n")
  name=$(feature_name "$n")
  [ -z "$name" ] && { say "· $n not in the scope, skipped"; continue; }
  case $status in done|dropped|existing) say "· $n $name is $status, skipped"; continue ;; esac
  branch=$(feature_branch "$n")

  if [ "$DRY_RUN" = 1 ]; then
    arch="no (spec already captured)"; spec_open "$n" && arch="yes, on $ARCH_MODEL"
    echo "$n  $name ($status)"
    echo "    branch $branch · architect: $arch · then develop, check verify, check review, test, sync on $BUILD_MODEL"
    continue
  fi

  # Anything left uncommitted from a cut off step belongs to the branch it was made on.
  commit_leftovers "Autopilot: work in progress found before feature $n"
  current=$(git rev-parse --abbrev-ref HEAD)
  if [ "$current" != "$branch" ]; then
    if git rev-parse --verify -q "$branch" >/dev/null; then
      git switch -q "$branch" || stop "could not switch to $branch"
    else
      # New branch from the latest finished work: wherever the last feature ended.
      git switch -q -c "$branch" || stop "could not create $branch"
    fi
  fi
  say "== $n $name on $branch"

  spec_open "$n" && architect "$n" "$name"
  # The spec can rename the branch (it names the spec folder); follow it so the feature lives on one branch.
  newbranch=$(feature_branch "$n")
  if [ "$newbranch" != "$branch" ] && ! git rev-parse --verify -q "$newbranch" >/dev/null; then
    git branch -m "$newbranch" && branch=$newbranch && say "  branch renamed to $branch, after the spec"
  fi

  develop "$n" "$name"
  check "$n" "$name" verify
  check "$n" "$name" review
  soft_step "$n" "$name" test "/test $name"
  soft_step "$n" "$name" sync "/sync"
  gate "$n" "$name"
  say "✓ $n $name finished on $branch"
done

say "Autopilot finished features $FROM to $TO"
if [ -s "$NEEDS_YOU" ]; then
  say "Some things are waiting for you: $NEEDS_YOU"
  notify "Stint autopilot finished" "Done. A few things are waiting for you in .autopilot/needs-you.md"
else
  notify "Stint autopilot finished" "All features finished cleanly"
fi
