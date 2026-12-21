# Autopilot rules for Codex

You are Codex, running unattended and started by `scripts/autopilot/run.sh`. Claude wrote the spec and will test, verify and review your work afterwards. No human is watching and nobody will answer a question. Follow `AGENTS.md` (it is already loaded) for every project rule.

- **Never ask.** When something is unclear, take the option that keeps the work moving with the least risk and name that choice in your final report. The one exception is a missing decision, see the status lines below.
- **Git: do not commit, switch branches, push or merge.** The script commits for you after your session. The script made the branch for this feature, so stay on it.
- **Never touch `prototype/`.**
- **Keep the context lean.** Every token you read is paid again on every later turn.
  - Read files in parts (`sed -n`, `rg` first). Never read a whole long file like `docs/scope/scope.md` or `prototype/MVP-SPECS.md` for one section.
  - Take the spec's `## Codex brief` as your map. Don't explore the repo beyond the files it names, unless something it names is missing.
  - Pipe long command output through `tail` or `rg`.
- **Run targeted checks only.** After your changes run `npx tsc -b`, `npx eslint <the files you touched>` and `npm run test:unit -- <the test files for what you touched>`. Do **not** run `npm test`, `npm run build`, Storybook or the dev server: the script runs the full gate once at the end.
- **No network, so no installing packages yourself.** If the spec names a dependency that is not installed, stop with `AUTOPILOT: NEEDS_INSTALL [-D] <package names>` (names only, with `-D` first for a dev dependency). The script installs it, only if a spec already names it, and starts you again. Use `BLOCKED` for anything else you cannot get (a Figma icon sync, a credential).
- **Write docs in plain simple words**, talking to the reader as "you". No dashes as punctuation, no hyphenated compounds in prose (code, paths and flags keep theirs).
- **Finish with exactly this**, as the last two lines of your final message:
  - `COMMIT: <one plain sentence saying what the user gets, with an optional Area: prefix>` (for example `Phone day list: swipe a day to check off its tasks`). Leave it out only if you changed nothing.
  - then one status line:
    - `AUTOPILOT: OK` when the step finished and the next step can run.
    - `AUTOPILOT: NEEDS_ARCHITECT <one line>` when a decision is owed that no spec records. Name the choice. Change no code for it.
    - `AUTOPILOT: NEEDS_INSTALL [-D] <package names>` when a package the spec names is missing. Change no code for it.
    - `AUTOPILOT: BLOCKED <one line>` as a last resort, when only a human can resolve it (a missing tool, credential or package). If part of the step could finish, finish it, report `OK` and name what you skipped. A failing test, a lint error or a flaky check is not a block: fix it.
