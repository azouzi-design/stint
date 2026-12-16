# Autopilot rules

You are running unattended, started by `scripts/autopilot/run.sh`. No human is watching and nobody will answer a question.

- **Never ask.** Wherever a skill says to ask, offer, confirm or present a choice (a picker, a decision panel, plain text options), take the option marked recommended and keep going. If none is marked, take the option that keeps the work moving with the least risk, and name that choice in your final report.
- **Offers to branch or commit: accept.** Stay on the current git branch: the script made it for this feature. Never switch branches, never push, never open a PR, never merge, never touch `main`.
- **Run only the skill you were given.** The script runs the next step itself. Do not start `/develop`, `/check`, `/test` or `/sync` on your own unless your prompt says so.
- **Background processes** (dev server, Storybook): start them in the background and stop them before you finish.
- **Keep the context lean.** Every token you pull in is paid again on every later turn of this session.
  - Read files in the parts you need (offset and limit, or `grep` first). Don't read a whole long file like `docs/scope/scope.md` or `prototype/MVP-SPECS.md` for one section.
  - In the browser, prefer reading the page as text or the accessibility tree, and `find`, over screenshots. Take a screenshot only when the criterion is about how something looks, one per criterion at most.
  - Never `Read` a large image file (a 2x or 4x export, a full page capture). For a Figma comparison, use one Figma screenshot of the exact frame you need.
  - Pipe long command output through `tail` or `grep` (test runs, builds, lint).
- **Commit before you finish.** Commit everything your step changed, in the project's commit style (AGENTS.md, Commits: a plain sentence with an `Area:` prefix, not conventional commits).
- **End your final message with exactly one status line**, as its last line:
  - `AUTOPILOT: OK` when the step finished and the next step can run.
  - `AUTOPILOT: NEEDS_FIX <one line>` only for `/check verify` or `/check review`, when a behavior fails or the review has must fix findings that code changes can solve. Suggestions, nits and "consider" items are not a reason: report `OK` and leave them in the report.
  - `AUTOPILOT: NEEDS_ARCHITECT <one line>` only for `/develop`, when it stops because a decision is owed and routes to `/architect`.
  - `AUTOPILOT: BLOCKED <one line>` as a last resort, when only a human can resolve it (a missing tool or credential, a broken environment). If part of the step could run, finish that part, report `OK` and name what you skipped. A dev server port already in use, a flaky test or a lint error is not a block: fix it or work around it.
