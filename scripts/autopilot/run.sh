#!/usr/bin/env bash
# Autopilot: runs the feature workflow from docs/scope/scope.md unattended, one feature at a time.
# Per feature: /architect (claude opus, only if the spec box is open) → develop (Codex, one milestone per session; BUILD_AGENT=claude
# for the old all Claude flow) → /check verify (claude sonnet + Chrome) → /check review (claude opus) → /test → /sync (claude sonnet),
# then lint, build and tests must pass before the next feature starts. Every step is a fresh headless session; Codex does the fixes too.
# Codex token use per session lands in .autopilot/codex-usage.tsv. `--smoke` runs one tiny Codex call to prove the wiring.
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
BUILD_MODEL=${BUILD_MODEL:-sonnet}     # test, verify and sync (and everything when BUILD_AGENT=claude)
REVIEW_MODEL=${REVIEW_MODEL:-opus}     # /check review: a fresh, stronger reader than the one that wrote the code
LIMIT_WAIT=${LIMIT_WAIT:-1800}     # seconds to wait when a usage limit is hit
LIMIT_TRIES=${LIMIT_TRIES:-24}     # 24 waits of 30 minutes = 12 hours
FIX_PASSES=${FIX_PASSES:-2}        # /debug passes after a failing gate (lint, build, tests)
CHECK_FIX_PASSES=${CHECK_FIX_PASSES:-1}  # /debug passes after a failing verify or review; what stays open is noted
# Plugins and claude.ai connectors these steps never use. Each one adds tools and text to every turn of every
# session, so autopilot sessions start without them. Figma and Claude in Chrome stay.
PLUGINS_OFF=${PLUGINS_OFF:-"vercel@claude-plugins-official skill-creator@claude-plugins-official everyaisle-design@synced product-hunt-prospecting@synced prospect-research@synced icp-description@synced azouzi-design-context@synced hiring-signal-prospecting@synced my-skill-creator@synced ahmed-voice@synced paper-desktop@synced design@synced cowork-plugin-management@synced"}
DEVELOP_RUNS=${DEVELOP_RUNS:-8}    # build sessions per feature (one milestone each with Codex), as long as each one makes progress

# Who builds. Claude writes the spec (opus), then tests, verifies in Chrome, reviews and syncs (sonnet, opus for review).
# Codex builds the code, one milestone per fresh session, and does every fix. BUILD_AGENT=claude runs the old all Claude flow.
BUILD_AGENT=${BUILD_AGENT:-codex}  # codex | claude
CODEX_BUILD_MODEL=${CODEX_BUILD_MODEL:-gpt-6.2-sol};         CODEX_BUILD_EFFORT=${CODEX_BUILD_EFFORT:-medium}       # a milestone
CODEX_ESCALATE_MODEL=${CODEX_ESCALATE_MODEL:-gpt-6.3-astra}; CODEX_ESCALATE_EFFORT=${CODEX_ESCALATE_EFFORT:-medium} # a retry, or a fix from a verify or review report
CODEX_GATE_MODEL=${CODEX_GATE_MODEL:-gpt-6.2-sol};           CODEX_GATE_EFFORT=${CODEX_GATE_EFFORT:-low}            # lint, build or test breakage
CODEX_IDLE=${CODEX_IDLE:-600}   # seconds without any output before a Codex session counts as stuck
SMOKE=0

while [ $# -gt 0 ]; do
  case $1 in
    --from) FROM=$2; shift 2 ;;
    --to) TO=$2; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    --smoke) SMOKE=1; shift ;;   # one tiny Codex call: proves the command line, the status line and the token log work
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

ROOT=$(git rev-parse --show-toplevel) || exit 1
cd "$ROOT" || exit 1
STATE_DIR=$ROOT/.autopilot
mkdir -p "$STATE_DIR/logs" "$STATE_DIR/bin"

# Run from a copy in .autopilot/bin, so switching branches can never change or remove the running script,
# and keep the Mac awake for the whole run.
if [ "$DRY_RUN" = 0 ] && [ "$SMOKE" = 0 ] && [ -z "${AUTOPILOT_AWAKE:-}" ]; then
  here=$(cd "$(dirname "$0")" && pwd)
  cp "$here/run.sh" "$here"/*.md "$STATE_DIR/bin/"
  AUTOPILOT_AWAKE=1 exec caffeinate -is bash "$STATE_DIR/bin/run.sh" --from "$FROM" --to "$TO"
fi

SCOPE=docs/scope/scope.md
# The prompt files live next to the script; a run uses the copies in .autopilot/bin so a branch switch can't change them.
PROMPTS=$STATE_DIR/bin
[ -f "$PROMPTS/rules.md" ] || PROMPTS=$(cd "$(dirname "$0")" && pwd)
RULES=$PROMPTS/rules.md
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
has_spec() { section "$1" | grep -qE 'specs/[0-9]{4}-'; }
# A spec is owed when its box is open, or when the feature links to none at all. Codex builds only from a spec.
# With Codex, a feature that links no spec and is not built yet needs one too; Claude's /develop can build without.
needs_spec() { spec_open "$1" || { [ "$BUILD_AGENT" = codex ] && ! has_spec "$1" && ! build_ticked "$1"; }; }
build_ticked() { section "$1" | grep -qE '^- \[x\] Build it'; }
ticked_count() { section "$1" | grep -cE '^ *- \[x\]'; }
# "total open" of the milestone sub boxes under the Build it box.
milestone_counts() { section "$1" | awk '/^- \[[ x]\] Build it/ { on = 1; next } on && /^- \[/ { exit } on && /^ +- \[[ x]\]/ { t++ } on && /^ +- \[ \]/ { o++ } END { print t + 0, o + 0 }'; }
# Built when the Build it box is ticked, or when it has milestones and every one of them is ticked.
build_complete() { # n
  local t o
  build_ticked "$1" && return 0
  read -r t o <<<"$(milestone_counts "$1")"
  [ "$t" -gt 0 ] && [ "$o" -eq 0 ]
}

# Branch name: the spec folder's slug when the spec exists (feat/create-menu-grid), else the feature name's.
feature_branch() {
  local spec
  spec=$(section "$1" | grep -oE 'specs/[0-9]{4}-[a-z0-9-]+' | head -1 | sed -E 's#specs/[0-9]{4}-##')
  if [ -n "$spec" ]; then echo "feat/$spec"; else echo "feat/$(slug "$(feature_name "$1")")"; fi
}

# --- progress ----------------------------------------------------------------

is_done() { grep -qx "$1 $2" "$PROGRESS"; }
# The branch a feature lives on, remembered across runs. The scope file differs from branch to branch, so working the
# name out again on a resume (from whatever branch happens to be checked out) can point at the wrong, stale one.
saved_branch() { awk -v n="$1" '$1 == n && $2 == "branch" { b = $3 } END { print b }' "$PROGRESS"; }
save_branch() { [ "$(saved_branch "$1")" = "$2" ] || echo "$1 branch $2" >> "$PROGRESS"; }
mark_done() { echo "$1 $2" >> "$PROGRESS"; }

commit_leftovers() { # message [body]: the body defaults to the Claude trailer; Codex commits say who wrote them
  [ -z "$(git status --porcelain)" ] && return 0
  git add -A && git commit -q --no-verify -m "$1" -m "${2:-Co-Authored-By: Claude <noreply@anthropic.com>}" \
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

# --- Codex sessions ----------------------------------------------------------------

# The last line that starts with a prefix, ignoring the markdown a model sometimes wraps it in (**bold**, `code`, a bullet).
tagged_line() { # prefix text
  printf '%s\n' "$2" | sed -E 's/^[[:space:]*`>-]+//; s/[[:space:]*`]+$//' | grep -E "^$1" | tail -1
}

CODEX_USAGE=$STATE_DIR/codex-usage.tsv   # one line per Codex session: label, model, effort, input, cached, output tokens

# Total token counts of one session's JSON events (a session can have several turns): "input cached output".
codex_tokens() { # log
  jq -rR 'fromjson? | select(.type == "turn.completed") | .usage | [.input_tokens // 0, .cached_input_tokens // 0, .output_tokens // 0] | @tsv' "$1" 2>/dev/null \
    | awk '{ i += $1; c += $2; o += $3 } END { printf "%d %d %d", i, c, o }'
}

# A usage limit shows in stderr or in an error event, never in a token count, so look only there.
codex_limited() { # log
  { cat "$1.err"; grep -E '"type":"(error|turn\.failed)"' "$1"; } 2>/dev/null \
    | grep -qiE 'usage limit|rate limit|limit reached|too many requests|try again|quota'
}

# Codex sometimes goes quiet for good after a command finishes. Each session runs in its own process group, so that
# stopping it also stops whatever it started. If it writes nothing for CODEX_IDLE seconds it is stopped, and with no
# status line run_codex takes its normal retry path.
CODEX_PID=""
alive() { local st; st=$(ps -o stat= -p "$1" 2>/dev/null); [ -n "$st" ] && [ "${st#Z}" = "$st" ]; }
stop_codex() { # pid: ask the group to stop, wait up to 30 seconds, then insist
  local pid=$1 i
  kill -TERM -- "-$pid" 2>/dev/null
  for i in 1 2 3 4 5 6; do alive "$pid" || break; sleep 5; done
  kill -KILL -- "-$pid" 2>/dev/null
}
trap '[ -n "$CODEX_PID" ] && stop_codex "$CODEX_PID"; exit 130' INT TERM
watch_codex() { # pid
  local pid=$1 idle=0 size=-1 now
  CODEX_PID=$pid
  while alive "$pid"; do
    sleep 5
    now=$(stat -f %z "$log" 2>/dev/null || echo 0)
    if [ "$now" = "$size" ]; then idle=$((idle + 5)); else idle=0; size=$now; fi
    if [ "$idle" -ge "$CODEX_IDLE" ]; then
      say "  no output for $((CODEX_IDLE / 60)) minutes, stopping the codex session"
      stop_codex "$pid"
      break
    fi
  done
  wait "$pid" 2>/dev/null
  CODEX_PID=""
}

COMMIT_MSG=""
# Runs one headless Codex session. Sets STATUS (its AUTOPILOT line) and COMMIT_MSG (its COMMIT line), logs the tokens it used.
# Retries like run_claude: a usage limit waits, a crash or a missing status line gets two more tries.
run_codex() { # label model effort prompt
  local label=$1 model=$2 effort=$3 prompt=$4 limits=0 crashes=0 wait toks result
  local log="$LOG_DIR/$label.jsonl" last="$LOG_DIR/$label.last.txt"
  COMMIT_MSG=""
  while :; do
    say "→ $label on codex $model ($effort effort)"
    rm -f "$last"
    perl -e 'setpgrp(0, 0); exec @ARGV' codex exec --ephemeral -m "$model" -c "model_reasoning_effort=\"$effort\"" -c 'approval_policy="never"' \
      -s workspace-write --json -o "$last" - <<<"$prompt" >"$log" 2>"$log.err" &
    watch_codex $!
    toks=$(codex_tokens "$log")
    printf '%s\t%s\t%s\t%s\n' "$label" "$model" "$effort" "$(printf '%s' "$toks" | tr ' ' '\t')" >> "$CODEX_USAGE"
    # shellcheck disable=SC2086
    set -- $toks
    say "  tokens: ${1:-0} in (${2:-0} cached), ${3:-0} out"
    result=$(cat "$last" 2>/dev/null)
    STATUS=$(tagged_line 'AUTOPILOT: ' "$result")
    COMMIT_MSG=$(tagged_line 'COMMIT: ' "$result" | sed 's/^COMMIT: //')
    [ -n "$STATUS" ] && { say "  $STATUS"; return 0; }

    if codex_limited "$log"; then
      limits=$((limits + 1))
      [ "$limits" -gt "$LIMIT_TRIES" ] && stop "$label hit a Codex usage limit $LIMIT_TRIES times in a row"
      wait=$(limit_wait "$log" "$log.err" "$last")
      say "  codex usage limit, waiting $((wait / 60)) minutes for it to reset ($limits of $LIMIT_TRIES)"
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
    STATUS="AUTOPILOT: BLOCKED the codex session ended without a status line three times (see $log)"
    say "  $STATUS"
    return 0
  done
}

# Codex has no network, so it asks for a package by name (AUTOPILOT: NEEDS_INSTALL [-D] name...) and the script installs it here.
# Only a well formed name that some spec already names is installed: a typo or an invented package never gets in.
install_packages() { # args
  local arg base flags="" pkgs=""
  for arg in $1; do
    case $arg in
      -D|--save-dev) flags="$flags $arg" ;;
      *)
        printf '%s' "$arg" | grep -qE '^(@[a-z0-9._-]+/)?[a-z0-9][a-z0-9._-]*(@[0-9A-Za-z.^~*-]+)?$' \
          || { say "  refusing to install '$arg': not a plain package name"; return 1; }
        base=$(printf '%s' "$arg" | sed -E 's/^(@?[^@]+)@.*$/\1/')
        grep -rqF -- "$base" docs/specs \
          || { say "  refusing to install '$base': no spec names it"; return 1; }
        pkgs="$pkgs $arg" ;;
    esac
  done
  [ -n "$pkgs" ] || return 1
  say "  installing for codex:$flags$pkgs"
  # shellcheck disable=SC2086
  npm install $flags $pkgs >>"$LOG_DIR/install.log" 2>&1 || { say "  npm install failed (see $LOG_DIR/install.log)"; return 1; }
}

# One build step, by whoever builds (BUILD_AGENT). The tier picks the Codex model:
#   build     a milestone                                   escalate  a retry, or a fix from a verify or review report
#   gate      lint, build or tests broke
# Codex gets the rules, the step's prompt file and the task text; Claude gets the slash command it always had.
build_run() { # label tier step(develop|fix) n task claude_prompt [chrome]: Chrome only matters to a Claude fix that must see the app
  local label=$1 tier=$2 step=$3 n=$4 task=$5 claude_prompt=$6 chrome=${7:-} model effort prompt
  if [ "$BUILD_AGENT" = claude ]; then
    run_claude "$label" "$BUILD_MODEL" "$claude_prompt" "$chrome"
    return 0
  fi
  case $tier in
    build) model=$CODEX_BUILD_MODEL; effort=$CODEX_BUILD_EFFORT ;;
    escalate) model=$CODEX_ESCALATE_MODEL; effort=$CODEX_ESCALATE_EFFORT ;;
    gate) model=$CODEX_GATE_MODEL; effort=$CODEX_GATE_EFFORT ;;
    *) stop "build_run: unknown tier $tier" ;;
  esac
  prompt="$(cat "$PROMPTS/codex-rules.md" "$PROMPTS/codex-$step.md")

---
Feature $n: $task"
  run_codex "$label" "$model" "$effort" "$prompt"
  # Codex never touches git: the script commits what it wrote, with the message it gave.
  commit_leftovers "${COMMIT_MSG:-$(feature_title "$n"): work in progress}" "Written by Codex ($model, $effort effort)"
}

if [ "$SMOKE" = 1 ]; then
  say "Smoke test: one tiny Codex session on $CODEX_BUILD_MODEL"
  run_codex smoke "$CODEX_BUILD_MODEL" low "${SMOKE_PROMPT:-Reply with exactly one line and nothing else: AUTOPILOT: OK}"
  [ "$STATUS" = "AUTOPILOT: OK" ] && say "Smoke test passed (tokens are in $CODEX_USAGE)" || say "Smoke test FAILED: $STATUS"
  exit 0
fi

# --- the steps -------------------------------------------------------------------

# /architect: a feature without a spec can't be built, so this one is a hard stop after a retry.
architect() { # n name
  local n=$1 name=$2 try
  is_done "$n" architect && return 0
  local prompt="/architect $name"
  # Codex can't ask while it builds, so its spec must leave nothing to decide and end with a brief for it.
  [ "$BUILD_AGENT" = codex ] && prompt="$prompt

$(cat "$PROMPTS/architect-codex.md")"
  for try in 1 2; do
    run_claude "$n-architect-$try" "$ARCH_MODEL" "$prompt"
    case $STATUS in "AUTOPILOT: OK"*) break ;; esac
    [ "$try" = 2 ] && stop "feature $n ($name): /architect could not write the spec: $(reason)"
  done
  commit_leftovers "$(feature_title "$n"): spec"
  mark_done "$n" architect
}

# /develop: keeps resuming while each session ticks more milestones; stops only when it makes no progress twice.
develop() { # n name
  local n=$1 name=$2 run before stalls=0 tier
  is_done "$n" develop && return 0
  for run in $(seq 1 "$DEVELOP_RUNS"); do
    before=$(ticked_count "$n")
    # A session that ticked nothing is retried on the stronger Codex model.
    tier=build; [ "$stalls" -ge 1 ] && tier=escalate
    build_run "$n-develop-$run" "$tier" develop "$n" \
      "$name. Its section in docs/scope/scope.md starts at \`### $n.\`. Build the next milestone." "/develop $name"
    commit_leftovers "$(feature_title "$n"): work in progress"
    case $STATUS in
      "AUTOPILOT: NEEDS_ARCHITECT"*)
        is_done "$n" architect && stop "feature $n ($name): /develop still wants a decision after /architect ran: $(reason)"
        architect "$n" "$name"
        continue ;;
      "AUTOPILOT: NEEDS_INSTALL"*)
        install_packages "$(reason)" || stop "feature $n ($name): codex asked for packages that could not be installed: $(reason)"
        commit_leftovers "$(feature_title "$n"): install the packages the spec names"
        continue ;;
    esac
    if build_complete "$n"; then
      # Every milestone is ticked: close the Build it box ourselves if the session left it open.
      build_ticked "$n" || sed -i '' "/^### $n\\. /,/^### /s/^- \\[ \\] Build it/- [x] Build it/" "$SCOPE"
      commit_leftovers "$(feature_title "$n"): the build is complete"
      mark_done "$n" develop; return 0
    fi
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
  local n=$1 name=$2 kind=$3 pass=0 blocked=0 chrome="" prompt model=$BUILD_MODEL
  is_done "$n" "$kind" && return 0
  [ "$kind" = review ] && model=$REVIEW_MODEL
  [ "$kind" = verify ] && chrome=1
  prompt="/check $kind $name"
  while :; do
    run_claude "$n-$kind-$pass" "$model" "$prompt" "$chrome"
    commit_leftovers "$(feature_title "$n"): $kind notes"
    case $STATUS in
      "AUTOPILOT: OK"*) break ;;
      "AUTOPILOT: NEEDS_FIX"*)
        if [ "$pass" -ge "$CHECK_FIX_PASSES" ]; then
          note "$n" "$kind" "still open after $CHECK_FIX_PASSES fix pass(es): $(reason) (log $LOG_DIR/$n-$kind-$pass.jsonl)"
          break
        fi
        pass=$((pass + 1))
        local fix="Fix what the last \`/check $kind\` for $name reported (its newest report is under docs/specs or docs/reviews): $(reason)"
        build_run "$n-$kind-fix-$pass" escalate fix "$n" "$fix" "/debug $fix" "$chrome"
        case $STATUS in
          "AUTOPILOT: NEEDS_ARCHITECT"*|"AUTOPILOT: NEEDS_INSTALL"*)
            note "$n" "$kind" "the fix for what $kind found needs a decision or a package: $(reason)"
            commit_leftovers "$(feature_title "$n"): fixes from $kind"
            break ;;
        esac
        commit_leftovers "$(feature_title "$n"): fixes from $kind"
        prompt="/check $kind $name (a recheck after a fix: look again at the items the newest $kind report marks failing or must fix, and keep everything else that report already passed. Close out the run: tick every step the earlier report passed and every step this recheck now passes, in the spec's verify.md as well, and when no step is left failing or unrun, tick the Verify it box in docs/scope/scope.md. If steps were never run, leave their boxes open and list them)" ;;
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
    # The first fix is mechanical work for the cheap Codex tier; if it was not enough, the stronger model takes the second.
    local tier=gate; [ "$pass" -ge 2 ] && tier=escalate
    local fix="\`npm run lint && npm run build && npm test\` fails on this branch. The output is in $log. Make all three pass without weakening or skipping tests."
    build_run "$n-gate-fix-$pass" "$tier" fix "$n" "$fix" "/debug $fix"
    case $STATUS in
      "AUTOPILOT: NEEDS_ARCHITECT"*|"AUTOPILOT: NEEDS_INSTALL"*)
        commit_leftovers "$(feature_title "$n"): lint, build and tests, partial fix"
        stop "feature $n ($name): the fix for lint, build or tests needs a decision or a package: $(reason)" ;;
    esac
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
  # A feature that went through every step needs nothing from git: never switch branches for it.
  if is_done "$n" gate; then say "· $n $name finished on an earlier run, skipped"; continue; fi
  branch=$(saved_branch "$n"); renamable=0
  if [ -z "$branch" ] || ! git rev-parse --verify -q "$branch" >/dev/null; then branch=$(feature_branch "$n"); renamable=1; fi

  if [ "$DRY_RUN" = 1 ]; then
    arch="no (spec already captured)"; needs_spec "$n" && arch="yes, on $ARCH_MODEL"; is_done "$n" architect && arch="no (already done on an earlier run)"
    echo "$n  $name ($status)"
    if [ "$BUILD_AGENT" = codex ]; then
      echo "    branch $branch · architect: $arch · develop + fixes on codex $CODEX_BUILD_MODEL ($CODEX_BUILD_EFFORT), retries on $CODEX_ESCALATE_MODEL"
    else
      echo "    branch $branch · architect: $arch · develop + fixes on claude $BUILD_MODEL"
    fi
    echo "    then verify, test, sync on claude $BUILD_MODEL · review on claude $REVIEW_MODEL"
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
  save_branch "$n" "$branch"

  needs_spec "$n" && architect "$n" "$name"
  # The spec can rename the branch (it names the spec folder); follow it so the feature lives on one branch.
  newbranch=$(feature_branch "$n")
  if [ "$renamable" = 1 ] && [ "$newbranch" != "$branch" ] && ! git rev-parse --verify -q "$newbranch" >/dev/null; then
    git branch -m "$newbranch" && branch=$newbranch && save_branch "$n" "$branch" && say "  branch renamed to $branch, after the spec"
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
