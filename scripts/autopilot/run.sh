#!/usr/bin/env bash
# Autopilot: runs the feature workflow from docs/scope/scope.md unattended, one feature at a time.
# Per feature: /architect (opus, only if the spec box is open) → /develop → /check verify → /check review → /test → /sync (sonnet),
# then lint, build and tests must pass before the next feature starts. Each step is a fresh headless Claude session.
#
#   scripts/autopilot/run.sh                 # features 13 to 25
#   scripts/autopilot/run.sh --from 15 --to 18
#   scripts/autopilot/run.sh --dry-run       # print the plan, run nothing
#
# Resumable: finished steps are recorded in .autopilot/progress, so running it again continues where it stopped.
# Logs: .autopilot/logs/<feature>-<step>.jsonl (follow one live with: tail -f .autopilot/logs/*.jsonl | jq -r '.message.content[]?.text? // empty')
set -uo pipefail

FROM=13
TO=25
DRY_RUN=0
ARCH_MODEL=${ARCH_MODEL:-opus}
BUILD_MODEL=${BUILD_MODEL:-sonnet}
LIMIT_WAIT=${LIMIT_WAIT:-1800}   # seconds to wait when a usage limit is hit, then retry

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

# Keep the Mac awake for the whole run.
if [ "$DRY_RUN" = 0 ] && [ -z "${AUTOPILOT_AWAKE:-}" ]; then
  AUTOPILOT_AWAKE=1 exec caffeinate -is "$0" --from "$FROM" --to "$TO"
fi

SCOPE=docs/scope/scope.md
RULES=scripts/autopilot/rules.md
STATE_DIR=.autopilot
LOG_DIR=$STATE_DIR/logs
PROGRESS=$STATE_DIR/progress
mkdir -p "$LOG_DIR"
touch "$PROGRESS"

say() { printf '[%s] %s\n' "$(date +%H:%M:%S)" "$*" | tee -a "$STATE_DIR/run.log"; }

stop() {
  say "STOPPED: $*"
  osascript -e "display notification \"$*\" with title \"Stint autopilot stopped\"" >/dev/null 2>&1
  exit 1
}

# --- scope parsing -----------------------------------------------------------

table_status() { # n → status column of the "At a glance" row
  awk -F'|' -v n="$1" '$2 ~ "^ *"n" *$" { gsub(/ /, "", $5); print $5; exit }' "$SCOPE"
}

section() { # n → that feature's section of the scope
  awk -v n="$1" '
    $0 ~ "^### "n"\\. " { on = 1; print; next }
    on && /^##/ { exit }
    on { print }' "$SCOPE"
}

feature_name() { # n → lowercase name, as the scope's commands spell it
  section "$1" | head -1 | sed -E 's/^### [0-9]+\. //; s/ · .*$//' | tr '[:upper:]' '[:lower:]'
}

slug() { printf '%s' "$1" | sed -E 's/&/ /g; s/[^a-z0-9]+/-/g; s/^-+//; s/-+$//'; }

spec_open() { section "$1" | grep -qE '^- \[ \] .*\(spec\)'; }
build_ticked() { section "$1" | grep -qE '^- \[x\] Build it'; }

# --- progress ----------------------------------------------------------------

is_done() { grep -qx "$1 $2" "$PROGRESS"; }
mark_done() { echo "$1 $2" >> "$PROGRESS"; }

# --- running one step --------------------------------------------------------

STATUS=""
run_claude() { # label model prompt → sets STATUS to the AUTOPILOT line
  local label=$1 model=$2 prompt=$3 tries=0
  local log="$LOG_DIR/$label.jsonl"
  while :; do
    say "→ $label on $model: $prompt"
    claude -p "$prompt" \
      --model "$model" \
      --permission-mode bypassPermissions \
      --append-system-prompt "$(cat "$RULES")" \
      --chrome \
      --output-format stream-json --verbose \
      >"$log" 2>"$log.err"
    local result
    result=$(jq -rR 'fromjson? | select(.type == "result") | .result // ""' "$log")
    STATUS=$(printf '%s\n' "$result" | grep -E '^AUTOPILOT: ' | tail -1)
    if [ -z "$STATUS" ] && grep -qiE 'usage limit|rate limit|overloaded|limit reached' "$log" "$log.err"; then
      tries=$((tries + 1))
      [ "$tries" -gt 12 ] && stop "$label kept hitting a usage limit"
      say "  usage limit hit, waiting ${LIMIT_WAIT}s then retrying"
      sleep "$LIMIT_WAIT"
      continue
    fi
    [ -z "$STATUS" ] && STATUS="AUTOPILOT: BLOCKED no status line (see $log)"
    say "  $STATUS"
    return 0
  done
}

commit_leftovers() { # message
  if [ -n "$(git status --porcelain)" ]; then
    git add -A && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
    say "  committed leftover files: $1"
  fi
}

step() { # n name step-key model prompt
  local n=$1 name=$2 key=$3 model=$4 prompt=$5
  is_done "$n" "$key" && { say "✓ $n $key already done"; return 0; }
  run_claude "$n-$key" "$model" "$prompt"
  case $STATUS in
    "AUTOPILOT: OK"*) ;;
    *) stop "feature $n ($name), $key: ${STATUS#AUTOPILOT: }" ;;
  esac
  commit_leftovers "$(feature_title "$n"): files left after $key"
  mark_done "$n" "$key"
}

check_step() { # n name verify|review: on NEEDS_FIX runs /debug once, then checks again
  local n=$1 name=$2 kind=$3 attempt
  is_done "$n" "$kind" && { say "✓ $n $kind already done"; return 0; }
  for attempt in 1 2; do
    run_claude "$n-$kind-$attempt" "$BUILD_MODEL" "/check $kind $name"
    case $STATUS in
      "AUTOPILOT: OK"*)
        commit_leftovers "$(feature_title "$n"): $kind notes"
        mark_done "$n" "$kind"
        return 0 ;;
      "AUTOPILOT: NEEDS_FIX"*)
        [ "$attempt" = 2 ] && stop "feature $n ($name), $kind still failing after one fix pass: ${STATUS#AUTOPILOT: NEEDS_FIX }"
        commit_leftovers "$(feature_title "$n"): $kind notes"
        run_claude "$n-$kind-fix" "$BUILD_MODEL" "/debug Fix everything the last \`/check $kind\` for $name reported (read its newest report under docs/specs or docs/reviews): ${STATUS#AUTOPILOT: NEEDS_FIX }"
        case $STATUS in "AUTOPILOT: OK"*) ;; *) stop "feature $n ($name), fixing $kind: ${STATUS#AUTOPILOT: }" ;; esac
        commit_leftovers "$(feature_title "$n"): fixes from $kind" ;;
      *) stop "feature $n ($name), $kind: ${STATUS#AUTOPILOT: }" ;;
    esac
  done
}

feature_title() { section "$1" | head -1 | sed -E 's/^### [0-9]+\. //; s/ · .*$//'; }

gate() { # n
  local n=$1
  is_done "$n" gate && return 0
  say "→ $n gate: lint, build, tests"
  if (npm run lint && npm run build && npm test) >"$LOG_DIR/$n-gate.log" 2>&1; then
    mark_done "$n" gate
  else
    stop "feature $n: lint, build or tests fail (see $LOG_DIR/$n-gate.log)"
  fi
}

# --- main ----------------------------------------------------------------------

say "Autopilot: features $FROM to $TO"
for n in $(seq "$FROM" "$TO"); do
  status=$(table_status "$n")
  name=$(feature_name "$n")
  [ -z "$name" ] && { say "· $n not in the scope, skipped"; continue; }
  case $status in done|dropped|existing) say "· $n $name is $status, skipped"; continue ;; esac

  branch="feat/$(slug "$name")"
  if [ "$DRY_RUN" = 1 ]; then
    arch="no (spec already captured)"; spec_open "$n" && arch="yes, on $ARCH_MODEL"
    echo "$n  $name"
    echo "    branch $branch · architect: $arch · then develop, check verify, check review, test, sync on $BUILD_MODEL"
    continue
  fi

  # Branch from the latest finished work (wherever the last feature ended), or reuse this feature's branch.
  [ -n "$(git status --porcelain)" ] && stop "the working tree is not clean before feature $n"
  current=$(git rev-parse --abbrev-ref HEAD)
  if [ "$current" != "$branch" ]; then
    if git rev-parse --verify -q "$branch" >/dev/null; then git switch -q "$branch"; else git switch -q -c "$branch"; fi
  fi
  say "== $n $name on $branch"

  if spec_open "$n" && ! is_done "$n" architect; then
    step "$n" "$name" architect "$ARCH_MODEL" "/architect $name"
  fi

  if ! is_done "$n" develop; then
    for attempt in 1 2 3; do
      run_claude "$n-develop-$attempt" "$BUILD_MODEL" "/develop $name"
      case $STATUS in
        "AUTOPILOT: OK"*) ;;
        "AUTOPILOT: NEEDS_ARCHITECT"*)
          is_done "$n" architect && stop "feature $n ($name): develop still wants a decision after /architect ran"
          step "$n" "$name" architect "$ARCH_MODEL" "/architect $name"
          continue ;;
        *) stop "feature $n ($name), develop: ${STATUS#AUTOPILOT: }" ;;
      esac
      commit_leftovers "$(feature_title "$n"): files left after develop"
      build_ticked "$n" && break
      [ "$attempt" = 3 ] && stop "feature $n ($name): Build it is still not ticked after 3 develop runs"
      say "  Build it not ticked yet, resuming develop"
    done
    mark_done "$n" develop
  fi

  check_step "$n" "$name" verify
  check_step "$n" "$name" review
  step "$n" "$name" test "$BUILD_MODEL" "/test $name"
  step "$n" "$name" sync "$BUILD_MODEL" "/sync"
  gate "$n"
  say "✓ $n $name finished on $branch"
done

say "Autopilot finished features $FROM to $TO"
osascript -e 'display notification "All features finished" with title "Stint autopilot"' >/dev/null 2>&1
