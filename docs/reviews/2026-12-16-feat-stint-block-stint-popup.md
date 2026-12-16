# Review, feat/stint-block-stint-popup, 2026-12-16

**Reviewed by**: Claude Opus 5.5 (author on Claude Sonnet 5.5)
**Scope**: 45 files, branch vs base, `59deca9..HEAD` (59deca9 is the tip of feat/popup-shell-event-popup, reviewed separately)
**Verdict**: Changes requested

## Summary
The branch adds the three Stint looks (finished tint with chips, running black, paused gray) to the week and month grids, the Stint popup (title, task list with add line, notes, project heart, delete, read only facts row), and the typed data actions behind them (`updateStint`, `addStintTask`, `updateTask`, the `deleteItem` cascade and live guard). The code follows spec 0011 closely and is well built: pure helpers own the labels, every write goes through `src/data`, the pending text commits are guarded against StrictMode and late writes, and the minute tick still renders only the live column. Typecheck, lint and all 740 unit tests pass. The one thing that must change before merge is a story test that fails most of the time, which turns `npm test` (and the CI check) red. The verify doc says `npm test` passes, but it does not pass reliably.

## Major

### 🟠 `DeletedProject` Stint popup story fails most runs, `src/features/item-popup/stint/StintPopup.stories.tsx:213`
**Problem**: `await expect(await control('button', 'Project: ~deleted-Old pilot')).toBeVisible()` runs as soon as `settled()` returns. `settled()` waits only for the title to take focus, so the popup can still be in its enter animation, and jest-dom's `toBeVisible` then reports the heart as not visible. I ran the full storybook project once, and this story failed (`1 failed | 235 passed`). I then ran the file alone 3 times and it failed 2 of them (`Received element is not visible`).
**Why it matters**: `npm test` and the planned GitHub Actions check (lint, typecheck, unit and story tests) go red at random, which trains everyone to rerun or ignore failures. `verify.md` ticks "`npm test` → all unit and story tests pass", which is not reliably true. `NoTasks` (line 162) uses the same `toBeVisible` pattern right after `settled()` and is at risk of the same flake.
**Suggested fix**: Wrap the visibility checks in `waitFor`. Better still, assert what the story exists for: the heart's accessible name, then open the menu and check that the disabled, checked `~deleted-Old pilot` row is there, as the event popup's `DeletedProject` story does. Do the same for the `toBeVisible` in `NoTasks`. Rerun the file several times to confirm it is stable.

## Minor

### 🟡 Clicking a cleared task's own checkbox removes it in Safari and Firefox on macOS, `src/features/item-popup/stint/StintTaskList.tsx:28-31`
**Problem**: `handleBlur` keeps a line only when `event.relatedTarget` is inside the `<li>`. Safari, and Firefox on macOS, do not focus a `<button>` on mouse click, so clicking the line's own `TaskCheckbox` blurs the input with `relatedTarget === null`. A cleared (dirty, blank) task is then deleted, even though AC-10 says moving between a line's checkbox and its text field does not count. Keyboard `Shift+Tab` works, and the story tests run in Chromium, which does focus buttons on click, so they cannot catch this.
**Why it matters**: It only affects a task that is already blank, so no real text is lost. Still, the behavior differs by browser, and AC-10's contract is stated without a browser caveat.
**Suggested fix**: Handle `onPointerDown`/`onMouseDown` on the checkbox (for example `preventDefault()` so the input keeps focus, or set a "staying in line" flag that `handleBlur` reads). Or record the limitation in the spec.

### 🟡 The `deleteItem` cascade test does not check what must survive, `src/data/stint-actions.test.ts:88-97`
**Problem**: The test checks that the deleted Stint and its tasks are gone and that `checkFixture` is clean. It does not check that only those items left: tasks of other Stints, day tasks and events could be wrongly filtered and the test would still pass. The `status !== 'finished'` refusal is tested only through the running Stint. The paused case, which is the other AC-15 branch, is never exercised at the action level.
**Why it matters**: `deleteItem` is shared by every popup and now holds branching logic: series copy ids, the Stint cascade, the status guard and the clock guard. It is the action most likely to be widened again in feature 16.
**Suggested fix**: Assert that the item count after the delete is the count before minus 1 minus the Stint's task count, and that a task of another Stint (for example the running one's) is still present. Add a paused case on the `pausedStint` scenario.

## Nits
- ⚪ `src/ui/Ratio.tsx:23`: `Ratio` parses the display string on `/` to find the soft part, which ties it to the exact format `stintFacts` produces. Passing the two parts, or a `{ first, rest }` pair from `stintFacts`, would remove the hidden coupling.
- ⚪ `src/features/item-popup/stint/StintFactsRow.tsx:48`: `facts.focusedSpoken?.replace(/ focused$/, '')` takes apart a string that `stintFacts` just built. A `focusedValueSpoken` field (or building the cell label in `stintFacts`) would keep "one producer for Stint labels" honest.
- ⚪ `src/data/stint.ts:439-444`: `selectStintTaskCounts` fills a `Map` in place inside `reduce`. It is commented and local, but AGENTS.md says "never mutate in place". Building with `Map.groupBy` or `Object.groupBy` and then mapping would follow the rule literally.
- ⚪ `src/ui/calendar-item/CalendarItem.tsx:1035-1036`: the `foreground-secondary` untitled color on tinted blocks also changes untitled event blocks, and contradicts spec 0011 AC-1 ("`untitled` in `foreground-tertiary`"). The reason (contrast) is sound and recorded in `design.md`, but the spec text was not updated. The same goes for the tasks box (spec: `subtle` surface, `text-13`; built: `background` with border and shadow, `text-12`).
- ⚪ `src/features/item-popup/AGENTS.md`: still says "Only events have a body so far" and that the host handles only `findEvent`. It now has the Stint body and `findPopupItem`, so leave this for `/sync`.

## Strengths
- The pending text design in `StintTaskList` is careful. A per line dirty flag and a `pending` ref that is emptied before each add mean nothing is added twice. The StrictMode mount, cleanup, mount cycle never writes. A commit that lands after `Delete Stint` is made harmless by `addStintTask` and `updateTask` doing nothing for a missing target, which is the right layer for that guard.
- `stintFacts` is a clean single producer for the block chips, month rows, accessible names and popup cells. `toneOf` and `surfaceClass` end in exhaustive `never` checks.
- The minute tick stays narrow. `LiveColumn` alone computes `focusedMinutes`, and `WeekGrid` hands each column a per day counts record. The `LiveTick` story proves with a render counter that only the live column renders.
- The data writes keep identity: unchanged patches return the same object, and the tests assert that only the changed item is new. They also cover deep freezing, the delete refusal when the clock points at a finished Stint, and `checkFixture` staying clean after edits.
- Contrast was checked, not assumed. The Stint block stories turn the `color-contrast` rule on, and the token pairs hold up: `ring` on `inverse-border` is about 6.8:1, and `foreground-tertiary` on `muted` is about 4.65:1.

## Test coverage
Unit: `applyStintPatch`, `buildStintTask`, `selectStintTaskCounts`, `applyTaskPatch`, `stintFacts` for every state, the AC-6 names, `stintRangeLabel`, `showsBlockChips` and the store actions (`stint-actions.test.ts`) are all covered and pass (740/740). Stories cover every block state plain and selected, every tint, the live tick render count, month row tones, every popup state in AC-18 and the app flows (edit, pending text on close, switch with an event, delete with tasks, live tick, create, shortcuts off, month and day popover). Gaps: the flaky `DeletedProject` story (Major above); the `deleteItem` cascade test does not assert what survives, and the paused refusal is untested at the action level; the checkbox click path for a cleared task is only exercised by keyboard and in Chromium.
