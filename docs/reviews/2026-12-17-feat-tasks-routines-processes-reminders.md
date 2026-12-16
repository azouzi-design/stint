# Review, feat/tasks-routines-processes-reminders, 2026-12-17

**Reviewed by**: Claude Opus 5.5 (author mostly on Claude Sonnet 5.5, two commits on Claude Opus 5.5)
**Scope**: 74 files, branch vs base, `16a31f5..HEAD` (spec 0012 only; the earlier features on this branch have their own reviews)
**Verdict**: Approve with nits

## Summary
The change gives task, routine, process and reminder rows their checkbox, chips, bell and time on both grids, adds five popup bodies (task, routine, process, reminder, note), adds Reminder to the create menu, and backs it all with small pure data helpers, the most delicate being `splitRoutineRule`. I traced the routine split, stop and remove paths, the process `doneOn` rule, the popup host's lookup order and the grid checkbox's quiet press by hand, and found no blocker or major: the data stays valid, nothing mutates, and the opened copy keeps its id through every edit. What is left is one AC-8 edge for a process shown on several days, the month day popover still closing on a grid check, some duplicated row wiring, a test gap on the new `checkFixture` rules, and a fragile edge in the autopilot's new limit wait. Unit tests (777), `tsc -b` and ESLint all pass on the branch.

## Minor

### 🟡 Clicking another day's row of an open process leaves the popup on the first day, `src/app/useItemPopup.ts:67`
**Problem**: `onOpenItem` returns early when `openId.current === id`. A process is the first item type with a popup that shows on several days under one id. With its popup open from Monday, a click on Tuesday's row of the same process is not a press outside (`keepOpenOnItem` matches any `[data-item]` with that id, `PopupShell.tsx:148`), and `onOpenItem` then does nothing. The grid selects and focuses Tuesday's row, while the popup stays beside Monday's, and its `target.date` stays Monday.
**Why it matters**: AC-8 says a process shown on several days opens beside the row that was clicked. Escape then returns focus to Monday's row (a different column from the selected one), and `Delete process` sends focus to Monday's column. Nothing is lost, but the selection, the popup and focus return disagree. verify.md ticks this criterion, most likely from a closed popup.
**Suggested fix**: Compare `(date, id)`, not `id`, in the early return (the week grid AGENTS.md already says identity is `(date, id)`), and when only the date differs, update `date` and `getAnchor` in place (as `onRetarget` does) instead of remounting. A flow story that opens a process on one day and then clicks it on another would lock it.

### 🟡 A grid check still closes the month day popover and moves focus, `src/features/month-view/DayCard.tsx:137`
**Problem**: `ignoreOutside="[data-row-check]"` was added to every item popup body, but the day popover is also a `PopupShell` and passes only `keepOpenOn="[data-more]"`. With a day popover open, pressing a task or routine checkbox on another card counts as a press outside: the popover closes and its close autofocus moves focus to the card.
**Why it matters**: AC-1 says a press on the grid checkbox does not close an open popup, and the design note says the press moves no focus. The check itself still lands, so this is a small consistency gap, not data harm.
**Suggested fix**: Pass `ignoreOutside="[data-row-check]"` on the day popover too, or make it the `PopupShell` default for every grid anchored popup.

### 🟡 The row checkbox and trailing wiring is copied between the two grids, `src/features/week-grid/DayColumn.tsx:165` and `src/features/month-view/ItemRow.tsx:42`
**Problem**: Both files build the same `RowCheckbox` (the `Done: <text>` label, the routine versus task dispatch to `setRoutineDone` or `updateTask`) and the same `RowTrailing` condition, line for line.
**Why it matters**: The spec chose "one producer for row facts" so the week and month cannot drift. The facts are shared through `rowFacts`, but the label and the write are not, so a later change (feature 19's project chips, a new checkable type) has to land twice, and the `Done:` label is not under any unit test.
**Suggested fix**: Put the label in `rowFacts` (say `checkLabel`) and move the props building into one small helper both grids call, for example a `compactRowProps(item, view)` in `src/lib/calendar-item.ts` plus an `onCheck(item, done)` wrapper beside it. Neither feature then imports the other.

### 🟡 The new `checkFixture` rules are never shown to fail, `src/data/fixtures/check-fixture.ts:68`
**Problem**: Two new invariants were added: a stored routine copy must match its rule's `text`, `repeat` and `remind` (line 68), and `anchorDate` must be on or before `startDate` (line 156). The tests only run `checkFixture` over good data (`compact-actions.test.ts`, the scenario tests) and expect no problems. No test feeds a stale copy or a late anchor and expects a problem.
**Why it matters**: AC-19 leans entirely on `checkFixture` to prove the edits keep the data valid, and the spec's critical scenarios list "`checkFixture` catching a stale stored copy". A check that silently never fires (a wrong field, an inverted comparison) would make every AC-19 test pass for the wrong reason.
**Suggested fix**: Add two small cases in `build-fixtures.test.ts` beside the existing "reports a process whose doneOn does not match" test: a stored copy whose text differs from its rule, and a rule with `anchorDate` after `startDate`, each expecting one problem.

### 🟡 The autopilot's limit wait can sleep a whole day, `scripts/autopilot/run.sh:125`
**Problem**: `limit_wait` reads the last `resets <h>(:mm)(am|pm)` in the logs and, when that time is not later than now, adds 86400 seconds. If a retry five minutes after the named reset still hits a limit whose message names the same past time (a limit that clears a little late, or a second limit in the same window), the script sleeps about 24 hours instead of 30 minutes. It also reads the time as local time and ignores any timezone in the message, and `date -j -f` exists only on macOS (elsewhere it falls back to `LIMIT_WAIT`, which is fine).
**Why it matters**: An unattended run can stall for a day without saying why; the log line only says "waiting 1440 minutes".
**Suggested fix**: Only roll to tomorrow when the named time is more than, say, an hour in the past; otherwise fall back to `LIMIT_WAIT`. Capping any wait at a few hours would bound the damage too.

## Nits
- ⚪ `src/data/routines.ts:139`, a split from the first copy after a removed start day (or any split where the earlier part schedules nothing) leaves an earlier rule with zero copies; harmless now, but feature 27 will sync it. Skipping the earlier rule when it schedules no date would keep the rules list clean.
- ⚪ `src/features/item-popup/task/TaskPopup.tsx:34`, `close` calls `onClose('delete')` before `deleteItem`, while AC-9 says the task is deleted first. Both land in one batch, so the result is the same; swapping the two lines would match the spec's wording.
- ⚪ `src/features/item-popup/popup-props.ts:6`, `getAnchor` is typed `() => HTMLElement | null` instead of `AnchorGetter`, which is why `useFollowAnchor` takes a union; using `AnchorGetter` in both places drops the union.
- ⚪ `src/data/fixtures/scenarios.ts:122`, `last31stBefore` returns `days[days.length - 1]` typed as `DateKey`; it is always set in a 62 day window, but a short comment or a fallback would make that visible.
- ⚪ `src/features/week-grid/Rows.stories.tsx` and `src/features/month-view/Rows.stories.tsx` are near copies (about 220 lines each); a shared row story helper would halve them.
- ⚪ `src/app/CreateMenuFlow.stories.tsx:87`, several waits gained a 10 second timeout to stop failures on a busy machine; that hides slowness rather than explaining it. Fine for now, worth revisiting if more stories need it.
- ⚪ `scripts/autopilot/run.sh:139`, the local variable `wait` shadows the shell builtin of the same name; a name like `pause` reads clearer.

## Strengths
- `splitRoutineRule` is a careful pure function: the later part keeps the rule id so the opened copy's id never changes, a second keystroke edits in place, `anchorDate` keeps a 31st routine on the 31st after a text edit, and earlier stored copies are repointed to the new id. The unit tests cover each of these, frozen inputs included.
- `compact-actions.test.ts` runs a long chain of real store actions over frozen data and then asserts `checkFixture` finds nothing, which is a strong end to end proof of AC-19.
- The popup host now resolves the opened item before guessing an event copy, which cleanly fixes the `<ruleId>:<date>` versus `<eventId>:<date>` ambiguity the item popup AGENTS.md warned about.
- The grid checkbox's quiet press is handled at every layer that could react (`preventDefault` on pointer down, `ignoreOutside` on the popups, the skip in `useItemPopup`'s capture listener), and a flow story proves a popup stays open with focus inside.
- `rowFacts` gives the chips and the spoken name one source, with an exhaustive `never` check, and quiet text steps to `foreground-secondary` on project tints for contrast, documented in `design.md`.

## Test coverage
Strong overall. Every new pure helper has unit tests (`storeRoutineCopy`, `splitRoutineRule` in place, split, repeat restart, monthly clamp, `stopRoutineAfter`, `removeRoutineDay`, `applyProcessPatch`, `applyReminderPatch`, `applyNotePatch`, `rowFacts` and the row names). Every story name AC-20 lists exists in the week and month row stories and the popup stories, with play functions that check names, widths, caret position, Tab order and the slider keys, and `CompactItemsFlow.stories.tsx` drives check off on the grid, check off behind a popup, each popup's edits, the routine split, the deletes and create Reminder in the real app. Gaps: no negative test for the two new `checkFixture` rules (Minor above), no test for the `Done: <text>` checkbox label outside the flow stories, and no story for reopening a multi day process from another day (the AC-8 edge above). The scope's "Test it" step has not run yet and can pick these up.
