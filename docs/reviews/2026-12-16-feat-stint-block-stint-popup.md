# Review, feat/stint-block-stint-popup, 2026-12-16 (second pass)

**Reviewed by**: Claude Opus 5.5 (author on Claude Sonnet 5.5)
**Scope**: 50 files, branch vs base, `4e7145c..HEAD` (the branch is stacked on feat/popup-shell-event-popup, which is reviewed separately; 59deca9 and e02a98d are included)
**Verdict**: Approve with nits

## Summary
The branch adds the three Stint looks (finished tint with chips, running black, paused gray) to the week and month grids, the Stint popup (title, task list with add line, notes, project heart, delete, read only facts row), and the typed data actions behind them (`updateStint`, `addStintTask`, `updateTask`, the `deleteItem` cascade and live guard). The first pass asked for one change: a `DeletedProject` story that failed most runs. Commit ce3bf0a fixes it at the root (story tests now open popups without the `popup-in` fade, the same path reduced motion users get) and rewrites the story to assert what it exists for. I found no new blocker or major in a fresh pass over the whole diff. The two minors and five nits from the first pass are still open, and none of them blocks merge.

## Status of the first pass findings
- 🟠 **Fixed**: flaky `DeletedProject` story. Details under "How the fix was checked" below.
- 🟡 **Open**: clicking a cleared task's own checkbox removes it in Safari and Firefox on macOS (`StintTaskList.tsx` unchanged).
- 🟡 **Open**: the `deleteItem` cascade test does not check what must survive, and the paused refusal is untested (`stint-actions.test.ts` unchanged).
- ⚪ All five nits are **open** (`Ratio` parsing, `focusedSpoken.replace`, `Map` filled in `reduce`, untitled color vs spec AC-1, item-popup `AGENTS.md`). The `CalendarItem` nit had a wrong line number in the first pass (it said 1035-1036). The line is 117.

### How the fix was checked
- **Root cause, not a retry.** `.storybook/vitest.setup.ts` sets `--animate-popup-in: none` in an unlayered `:root` rule. That beats the `@theme static` value in `@layer theme`, and it is the same switch `index.css` already flips under `prefers-reduced-motion`. So tests now run a path real users can be on, not a test-only branch. `popup-out` stays on, so close timing and Radix presence are still exercised. The setup file is wired only into the `storybook` project in `vite.config.ts`.
- **Assertions were not weakened.** `DeletedProject` now opens the heart menu and asserts that the `~deleted-Old pilot` `menuitemradio` is checked and `aria-disabled`, which is what the first pass suggested and matches the event popup's story. `NoTasks` keeps its `toBeVisible`, which is now safe because nothing fades in.
- **One old assertion was wrong, and is now honest.** `PopupShell.stories.tsx:209` used to assert that the `sr-only` heading was `not.toBeVisible()`. jest-dom treats an `sr-only` element as visible, so that check only passed while the dialog was still at opacity 0. It would have started failing once the fade was off. It now asserts the `sr-only` class. That is a weaker kind of check (a class, not a behavior), but the old one was checking the animation, not the heading. Finding the dialog by its name `Date range` just above already proves the heading names it.
- **Other negative visibility checks.** The only other `not.toBeVisible` (`EventPopupFlow.stories.tsx:321`) runs on close inside `waitFor` and still has `popup-out`, so it is unaffected.

## Minor

### 🟡 Clicking a cleared task's own checkbox removes it in Safari and Firefox on macOS, `src/features/item-popup/stint/StintTaskList.tsx:28-31`
**Problem**: `handleBlur` keeps a line only when `event.relatedTarget` is inside the `<li>`. Safari, and Firefox on macOS, do not focus a `<button>` on mouse click, so clicking the line's own `TaskCheckbox` blurs the input with `relatedTarget === null`. A cleared (dirty, blank) task is then deleted, even though AC-10 says moving between a line's checkbox and its text field does not count. The stories run in Chromium only, which does focus buttons on click, so they cannot catch this.
**Why it matters**: Only an already blank task is lost, so no text is lost. But the behavior differs by browser, and AC-10 has no browser caveat.
**Suggested fix**: Call `preventDefault()` in the checkbox's `onPointerDown`/`onMouseDown` so the input keeps focus, or set a "staying in line" flag that `handleBlur` reads. Or record the limitation in the spec.

### 🟡 The `deleteItem` cascade test does not check what must survive, `src/data/stint-actions.test.ts:58-67`
**Problem**: The test checks that the Stint and its tasks are gone and that `checkFixture` is clean. It does not check that nothing else went with them, so a filter that also dropped other Stints' tasks, day tasks or events would still pass. The `status !== 'finished'` refusal is tested only through the running Stint. The paused case, the other AC-15 branch, is never run at the action level.
**Why it matters**: `deleteItem` is shared by every popup and now holds four branches: series copy ids, the Stint cascade, the status guard and the clock guard. It is the action most likely to be widened again in feature 16.
**Suggested fix**: Assert the count after the delete equals the count before, minus 1, minus the Stint's task count. Assert that a task of another Stint is still there. Add a paused case on the `pausedStint` scenario.

## Nits
- ⚪ `src/ui/Ratio.tsx:12`: `Ratio` splits the display string on `/` to find its soft part, which ties it to the exact format `stintFacts` produces. Passing the two parts would remove that hidden coupling.
- ⚪ `src/features/item-popup/stint/StintFactsRow.tsx:48`: `facts.focusedSpoken?.replace(/ focused$/, '')` takes apart a string `stintFacts` just built. A `focusedValueSpoken` field would keep "one producer for Stint labels" true.
- ⚪ `src/data/stint.ts:28-35`: `selectStintTaskCounts` fills a `Map` in place inside `reduce`. It is local and commented, but AGENTS.md says "never mutate in place". `Map.groupBy` and then a map over the groups would follow the rule literally.
- ⚪ `src/ui/calendar-item/CalendarItem.tsx:117`: the `foreground-secondary` untitled color on tinted blocks also changes untitled event blocks, and contradicts spec 0011 AC-1 ("`untitled` in `foreground-tertiary`"). The contrast reason is sound and recorded in `design.md`, but the spec was not updated. The tasks box is the same: the spec says `subtle` surface and `text-13`, the build has `background` with border and shadow and `text-12`.
- ⚪ `src/features/item-popup/AGENTS.md:3,14`: still says "Only events have a body so far" and that the host handles only `findEvent`. It now has the Stint body and `findPopupItem`. Leave this for `/sync`.

## Strengths
- The flake fix is the right kind of fix: one root cause, a switch the app already has for reduced motion, and a story rewritten to assert behavior (checked, disabled deleted project row) rather than visibility. It also exposed and corrected the `Headerless` assertion, which had only passed because of the fade.
- The pending text design in `StintTaskList` is careful. A dirty flag on each line, and a `pending` ref emptied before each add, mean nothing is added twice. The StrictMode mount, cleanup, mount cycle never writes. A late commit after `Delete Stint` does nothing because `addStintTask` and `updateTask` ignore missing targets, which is the right layer for that guard.
- `stintFacts` is the one producer for block chips, month rows, accessible names and popup cells. `toneOf` and `surfaceClass` end in exhaustive `never` checks.
- The minute tick stays narrow. Only `LiveColumn` and `LiveStintFacts` read `useMinuteNow`, and `WeekGrid` hands each column a per day counts record, so other columns stay memoized. The `LiveTick` story proves this with a render counter.
- Data writes keep identity (an unchanged patch returns the same object), and the tests assert that only the changed item is new, with frozen fixtures and `checkFixture` kept clean.

## Test coverage
Results seen on this pass: `npx tsc -b` clean, `npm run lint` clean. Two full `npm test` runs: both `80 passed (80)` test files and `976 passed (976)` tests, exit 0. `StintPopup.stories.tsx` alone, 5 runs: 9/9 each time. The popup story files together (`PopupShell`, `StintPopupFlow`, `EventPopupFlow`, `src/features/item-popup`), 3 runs: 59/59 each time. In the first pass the same file failed 2 of 3 runs.

Covered: unit tests for `applyStintPatch`, `buildStintTask`, `selectStintTaskCounts`, `applyTaskPatch`, `stintFacts` in every state, the AC-6 names, `stintRangeLabel`, `showsBlockChips` and the store actions. Stories cover every block state plain and selected, every tint, the live tick render count, month row tones, every AC-18 popup state, and the app flows (edit, pending text on close, switch with an event, delete with tasks, live tick, create, shortcuts off, month and day popover).

Gaps, unchanged from the first pass: the cascade test does not assert what survives, and the paused refusal is untested at the action level. The checkbox click path for a cleared task is only exercised by keyboard and in Chromium. Popup entry is now always tested without the fade, which is fine because no assertion depends on the animation itself.
