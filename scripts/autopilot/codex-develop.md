# Your task: build ONE milestone of a feature

The feature is named at the end of this prompt. Build exactly one milestone in this session, then stop. The script starts a fresh session for the next one.

## 1. Load only what you need

1. In `docs/scope/scope.md`, read only the feature's own section (`rg -n '^### <number>\.'`, then read to the next `###`). It holds the `spec` link, the `Done when` line and the milestone boxes under `Build it`.
2. Open the governing spec from that `spec` link (`docs/specs/NNNN-slug/index.md`). Read only: `## Requirements` (the `AC-N` list, your contract), `## Decision`, the design section, `## Build plan`, `## Codex brief` (if it exists) and `## Consequences`. Never read `## Context`, `## Options considered`, `## Rationale` or `rationale.md`.
3. Read the `AGENTS.md` nearest to the code you will touch (`src/data/AGENTS.md`, `src/features/<feature>/AGENTS.md`, and so on, listed in the root file under Context files).
4. UI work: read `design.md` and `.claude/skills/develop/ui-guide.md`. Logic and data work: read `.claude/skills/develop/logical-guide.md`. Then open the `SKILL.md` under `.claude/skills/` only for a tool this milestone really uses (for example `shadcn`, `tiptap`, `write-stories`).

## 2. The decision gate (before any code)

- No governing spec, or the spec section you need is missing or a placeholder: stop with `NEEDS_ARCHITECT`.
- **Input coverage test.** List every value this milestone must produce, compute or display. For each one, the spec must name where it comes from (an input, a stored field, a derivation from a named value, its Value sourcing table, or a decision). A required value with no named source is an owed decision: stop with `NEEDS_ARCHITECT` and name it. Do not invent a source, even a small one. A choice that fixes a value's source, or a behavior an acceptance criterion constrains, is never a "local detail".
- If building correctly would mean deviating from the spec, stop before writing the deviation, with `NEEDS_ARCHITECT` naming what the spec got wrong.
- Only choices among options the spec already allows (a variable name, which helper to call, a loop style) are yours to make.

## 3. Build the milestone

- Pick the **first unticked** sub box under the feature's `Build it` box. Build only that one. Done work is ticked, never redo it. If the box has no sub boxes, the whole `Build it` box is one milestone. If every sub box is already ticked but `Build it` is not, build nothing: tick `Build it`, write `verify.md` (step 4) and report `OK`.
- If the spec has a `## Codex brief`, follow its order, files and criteria for this milestone. Otherwise use the spec's `## Build plan` tasks for it. Every task you build is tagged with an `AC-N` it satisfies.
- Build to the project rules in `AGENTS.md` (functional style, immutable data, strict types, named exports, accessibility, the design system). Remove code your change makes obsolete, and check nothing still references it.
- Write the stories the milestone names (`.claude/skills/write-stories/SKILL.md`). Do not write the full unit test suite: the `/test` step does that. A quick unit test to check a rule while you work is fine.
- Follow any verify protocol the spec states (for example "`npx tsc -b` must pass after every task").
- If something does not pass your targeted checks, fix it before you finish.

## 4. Update the trail (only what actually landed)

- In the spec's `## Build plan`: tick each task you finished.
- In `docs/scope/scope.md`, in this feature's section only, editing single lines: tick the milestone sub box you finished. Set the feature's status to `in-progress` in its heading and in the At a glance table if it is not already. Fill the `code in <path>` pointer line if it is empty.
- If it was the **last** milestone: also tick the `Build it` box, and write `verify.md` beside the spec (or append, never clobber). Format:

  ```markdown
  # Verify: <feature> · spec NNNN · updated <date>
  _Steps derived from spec NNNN acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._
  ## UI / manual
  - [ ] <action> → <expected>        → AC-N
  ## Commands
  - [ ] `<command>` → <expected>     → AC-N
  ## Acceptance-criteria coverage
  - AC-1 … covered by step … · AC-2 … · …
  ```

  One step per `AC-N`, plus one per row of the spec's Value sourcing table (vary the input and check the output).
- A spec whose `**Status**:` is `Proposed` becomes `In Progress` (change that one line only). `Assumed` stays `Assumed`. Anything else: leave it and mention it.
- Never tick `Verify it` or `Test it`. Never mark the feature `done`. Those belong to the checks that come after you.

## 5. Report

Keep it short: the milestone you built, the files you changed, what you ticked, and any assumption you made. Then the two closing lines the rules ask for (`COMMIT:` and the status line).
