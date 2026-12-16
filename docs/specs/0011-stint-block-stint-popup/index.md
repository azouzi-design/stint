# 0011. Stint blocks in three states and the Stint popup

**Date**: 2026-12-16
**Status**: In Progress

## Summary

A Stint on the calendar now looks like what it is: a finished Stint is a block in its project tint with two small chips at the bottom (time focused, and tasks done out of total), the running Stint is black with its live focused time, and a paused one is grey with `(paused)` before its name. Clicking any Stint opens its popup beside it, drawn like the Figma `overlay-stint` frame, where you rename it, check off, add, edit and remove its tasks, write notes, pick its project, and read its focused time, task count and time range. It reuses the popup host, heart, notes editor and close rules from spec 0010, and like all of Phase 1 nothing is saved past a reload. Editing the focused time and the start and end of a Stint waits for the real timer (feature 30).

## Requirements

**User stories**:
- As someone looking back on my week, I want each finished Stint to show how long I focused and how many of its tasks I did, so that I can see my progress at a glance without opening anything.
- As someone in the middle of a Stint, I want the running one to stand out in black and the paused one in grey, so that I always know which block is live.
- As someone planning a Stint, I want to write its tasks in its popup and check them off as I go, so that the Stint holds its own small to do list.
- As someone who just made a Stint from the grid, I want its popup to open with the name ready to type, so that naming it is one step.
- As a keyboard or screen reader user, I want every part of the popup reachable by `Tab` and each block to say its state, focused time and tasks, so that nothing depends on seeing the chips.
- As the builder of features 16, 17 and 30, I want the Stint look, the task actions and the popup body in place, so that I only add the timer, the bar and the other item bodies.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: A finished Stint in the week grid is a block (spec 0006 AC-3) filled with its project tint, or `muted` with no project or a deleted one, with the 14 Stint mark and its title (or `untitled` in `foreground-tertiary`). Along its bottom left edge (4 in from the left and bottom, gap 2) sit up to two `MetaChip`s in the `default` tone: focused time (`hourglass`, `formatLength(focusedMin)`) only when `focusedMin > 0`, then tasks (`square-check`, `done/total`) only when the Stint has at least one task. The chips show only when the block is at least 48 px tall; a shorter block shows the title line alone.
- **AC-2**: The running Stint's block is `inverse` (black) whatever its project, with the Stint mark and title in `inverse-foreground` and its chips in the `inverse` tone. Its focused chip always shows the live focused time `focusedMinutes(clock, now)` and, when the clock has a `plannedMin`, the planned time after a slash (`22m/50m`); with no timecap it shows the focused time alone (`22m`). The tasks chip follows AC-1. The chip changes on each minute tick together with the block's growth, and spec 0006 AC-13 still holds (only the live column renders on a tick).
- **AC-3**: The paused Stint's block is `muted` whatever its project, with the Stint mark in `icon` gray and the title line reading `(paused) ` followed by the title (or `untitled`), all in `foreground-tertiary`. Its chips are in the `default` tone with the same content as AC-2 (the focused time holds still because the clock is paused). Like the running block, it keeps growing to the current minute (spec 0006), so its column still renders on each tick. The tone comes from the Stint's own `status`; a running or paused Stint with no matching clock (a broken fixture, which `checkFixture` reports) gets its tone but no focused chip.
- **AC-4**: In the month view, the live Stint's row takes the same tone as its block: `inverse` fill and `inverse-foreground` text when running; `muted` fill with the `(paused) ` prefix and `foreground-tertiary` text when paused. A finished Stint's row does not change. Month rows never show chips.
- **AC-5**: All three states keep visible focus and a visible selected mark. Focus is the existing outer `shadow-focus` glow, drawn outside the block on the white column, so it shows on black too. The selected mark on the running block and row is a 1 px inset ring in `inverse-foreground` instead of `foreground`. Text and icons on every Stint fill meet WCAG AA contrast, checked by the Storybook a11y addon on the state stories, with the finished story run on every project tint.
- **AC-6**: A Stint's accessible name is built in this order, each part only when it applies: type, title, time, state, focused, tasks, project. Finished `Stint, Write the research brief, 09:00 to 09:50, 47m focused, 1 of 3 tasks done, Research` (no focused part when `focusedMin` is 0, no tasks part with no tasks, so a planned block reads `Stint, untitled, 09:00 to 10:00`); live in the week grid `Stint, untitled, from 10:05, running, 22m of 50m focused, 1 of 2 tasks done` (`22m focused` with no timecap; `paused` in place of `running`). In the month view the live Stint's name leaves out the focused part for both running and paused (its rows do not read the clock; kept the same for both on purpose), and keeps the tasks part.
- **AC-7**: A click on a Stint in any state (or `Enter` on a focused one) in the week grid, in a month card row, or in a month day popover row opens that Stint's popup, with exactly the placement, switching, scrolling and dismiss rules of the event popup (spec 0010 AC-1 and AC-12): beside the item, one item popup at a time (a click on an event while a Stint popup is open opens the event's popup and the other way round), `Escape`, the close button, a click outside or a view change close it, and focus returns by the same close reasons. The popup sits top aligned beside the block, so a live block growing at the bottom does not move it. A Stint created from the create menu (spec 0009) opens its popup straight away with the empty title focused, beside the day card when it is counted in `+N items`.
- **AC-8**: The popup matches Figma `overlay-stint` (`2618:2362`): `w-popup-md` (360), the `PopupShell` surface; a header with the 20 Stint mark, the title field, then the heart, `⋯` and close icon buttons; a tasks box; a notes area; and a bottom row of three equal outline cells that show the focused time (`hourglass`), the task count (`square-check`, `done/total`) and the time range (`clock`, `start - end`). The popup is a non modal dialog named by the Stint's title (`untitled` when blank).
- **AC-9**: The title is an editable field in the header (`text-14 font-semibold`, placeholder `Name this Stint`, labelled `Title`, at most 80 characters). It takes focus when the popup opens, caret at the end. Each keystroke saves: the text as typed, and an empty field saves `null`. The grid shows the new title at once, and a title that is `null`, empty or only spaces shows as `untitled`.
- **AC-10**: The tasks box lists the Stint's tasks in `order`. Each line is a 28 tall row with a checkbox (`role="checkbox"`, `aria-checked`, the `square-placeholder` or `square-check` icon, labelled by the task's text) and a text field (labelled `Task`). Checking or unchecking saves `done` at once; a done task's text is struck through in `foreground-tertiary`, and the tasks chip on the block and in the popup update at once. Each keystroke in a text field saves the text as typed (as the event title does). A task whose text is empty or only spaces is removed when focus leaves its whole line (moving between its own checkbox and text field does not count) or when the popup closes; this applies only to a task you edited to blank in this popup, never to a stored task you did not touch. `Enter` in a task's text field moves focus to the next line's text field (or to the add line after the last task), and a blank task left that way is removed.
- **AC-11**: The last line of the tasks box is the add line (`square-placeholder` in `muted-foreground`, placeholder `Add a task`, labelled `Add a task`). `Enter` with text adds a task at the end of the list (text trimmed, `done: false`, the Stint's project) and clears the line, focus staying in it; `Enter` on a blank line does nothing. Text left in the add line is added the same way when the line loses focus or the popup closes. Nothing is ever added to a Stint that no longer exists (for example text left in the add line while `Delete Stint` runs). A Stint with no tasks shows only the add line. The tasks box grows with its lines up to 8 task lines plus the add line (about 260 px), then scrolls inside itself, and after an add the add line scrolls into view (`block: 'nearest'`).
- **AC-12**: The notes area is the shared `RichTextField` exactly as in spec 0010 AC-5 (placeholder `Add notes`, labelled `Notes`, a textless document saves `null`), saving into the Stint's `notes`.
- **AC-13**: The bottom row is read only text, not buttons. Focused: a finished Stint shows `formatLength(focusedMin)` (`0m` when 0); the live Stint shows the same live value as its block chip (AC-2), changing each minute while the popup is open. Tasks: `done/total` (`0/0` with no tasks). Time: a finished Stint shows `09:00 - 09:50`; the running or paused one shows `10:05 - now`. A running or paused Stint with no matching clock shows `0m` and `10:05 - now`. Each cell carries an accessible label: `Focused 47m` (live: `Focused 22m of 50m`), `1 of 3 tasks done`, `09:00 to 09:50` (live: `from 10:05`).
- **AC-14**: The heart is the shared project picker with the menu and labels of spec 0010 AC-10, setting the Stint's `projectId`. A finished block's tint changes at once; the running and paused fills do not change (they ignore the project), but their accessible name does. The project of the Stint's existing tasks does not change.
- **AC-15**: The `⋯` button opens a menu with `Delete Stint` (`trash-can`). On a finished Stint it removes the Stint and every task inside it, closes the popup (reason `delete`, called right after the delete as the event popup does) and moves focus to the opened day's column (week) or card (month), with no confirm (spec 0010 AC-11 rule). On the running or paused Stint the item is shown disabled, and the delete action itself refuses any Stint that is not `finished` or that the clock points at (nothing changes), so the clock never points at a missing item.
- **AC-16**: Every control is reachable by `Tab` in this order: title, heart, `⋯`, close, then for each task its checkbox and its text field, then the add line, then notes. While the popup is open the app shortcuts never fire (the `item-popup` scope, spec 0010 AC-13).
- **AC-17**: Every edit replaces the items array in the data store with a new one in which only the changed item is a new object (an added task is one new item at the end; a delete leaves out the Stint and its tasks); nothing is mutated, and nothing is written to any storage (a reload shows the fixtures again). After any sequence of edits, `checkFixture` over the store's data reports no task placed in a missing Stint and no live Stint without its clock.
- **AC-18**: Stories cover the block states (`Finished`, `FinishedNoTasks`, `PlannedZeroFocus`, `ShortNoChips`, `ProjectTint` (every tint), `Running`, `RunningNoTimecap`, `Paused`, each also `Selected`), the month row tones, and the Stint popup on fixtures (`FinishedWithTasks`, `NoTasks`, `Running`, `Paused`, `LongTaskList`, `DeletedProject`, `NearRightEdge`, `NearBottomEdge`), plus App flow stories on the fixture scenarios with `STORY_NOW`. Play functions check AC-1 to AC-3, AC-6, AC-7, AC-9 to AC-11, AC-13, AC-15 and AC-16, and every story passes the Storybook a11y check.

## Decision

**Chosen option**: Option 1: give the shared calendar item parts a Stint tone and a chips slot, add the Stint body to the existing item popup host, and add small typed Stint and task actions to `src/data`.

The look stays in `src/ui/calendar-item/` (display props only), the mapping from a Stint to those props stays in pure helpers in `src/lib/calendar-item.ts`, the popup body lives in `src/features/item-popup/stint/`, and every write goes through `src/data`.

**Implementation skills**: `tiptap` (`ueberdosis/tiptap`, `.claude/skills/tiptap/`, the notes editor reused as is) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the `⋯` menu) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`, keeping the minute tick cheap) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`, the tone and chips slot on the shared parts) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (each with the runner up; this ran unattended, so each takes the recommended pick):
- **Design source is Figma**, file `XdMqWjEsKmr3gcvzPFwuHX`: blocks in `Calendar Items by type` (`2617:670`: finished `2617:1226` and `2617:1214`, paused `2617:1250`, running `2617:1450`) and the popup `overlay-stint` (`2618:2362`, shown in `Edit element` `2618:2165`). Read exact values with the Figma MCP at build time; Figma wins on sizes and colors, this spec wins on behavior. Runner up: `design.md` alone (it has no Stint block or popup layout).
- **The paused icon is the Stint mark in `icon` gray.** The Figma layer is a frame named `human-arms-down` that draws a gray mark, not a Central icon instance; no new icon is synced. Runner up: sync a `human-arms-down` Central icon (a new glyph for one state, and the frame is not an icon instance).
- **Durations use the existing `formatLength`** (`25m`, `1h`, `1.5h`, `1h20m`) on chips, in the popup and in names. Figma draws decimal hours (`1.33h`, `1.02/1.33h`), which read poorly (1.02h is 61 minutes) and would disagree with the event popup's length control. Runner up: a new decimal hours format matching Figma to the letter.
- **Live focused chip is `focused/planned`.** With a timecap the chip shows both (`22m/50m`, as Figma draws it); with no timecap it shows the focused time only. Runner up: focused only (hides how much is left).
- **Running and paused ignore the project tint.** Black and gray are the state signal (scope: "running in black, paused in grey"); the project still shows in the popup heart and the name, and returns as the fill once finished. Runner up: tint the paused block (it would then look like a finished one).
- **Chips hide on short blocks and on zero values.** No chips under 48 px (title line 20 plus chips 20 plus padding); no `0m` chip on a finished Stint (a planned block made from the grid, spec 0009) and no `0/0` tasks chip. The popup always shows all three facts. Runner up: always show both chips (noise on every planned block).
- **Month rows show the live tone only.** A 20 px row has no room for chips; the black or gray row keeps the live Stint findable in a month. Runner up: no change in the month (the live Stint would look like any finished one there).
- **Focused time and start and end are read only in this feature.** The scope's done line asks for name, tasks and notes; correcting a finished Stint's focused time and times carries MVP rules (refuse a future end, over 16 hours) that belong with the real timer, feature 30, and moving or stretching a block is feature 20. Runner up: reuse `TimeSelect` and the length menu now (ships time edits before their rules are designed, and v2 forbids crossing midnight where the MVP allowed it).
- **Tasks: checkbox plus a single line text field, removed by clearing.** A line is a `TaskCheckbox` and an input; clearing the text and leaving removes the task (the MVP rule), so there is no `×` button (Figma draws none, and it would add a Tab stop per task). Long text scrolls inside its field. Runner up: an auto growing textarea per task, as the MVP wrapped long text (heavier, and Figma draws fixed 28 rows); kept as a follow up.
- **The checkbox is a shared part.** `TaskCheckbox` goes in `src/ui/` (a `button` with `role="checkbox"`, `aria-checked`, the two icons, a label prop) because feature 16 checks off tasks and routines on grid rows with the same control. Runner up: local to the Stint popup (feature 16 would move it later).
- **Task writes are generic.** `updateTask(id, patch)` changes any task's `text` or `done` (a Stint's task now, a day task in feature 16); `addStintTask(stintId, text)` builds a task placed in the Stint at the end of its order; removing a task is the existing `deleteItem`. Runner up: Stint specific task actions (feature 16 would write a second set).
- **Deleting a Stint deletes its tasks**, and `deleteItem` refuses the Stint the clock points at. A task placed in a missing Stint would be orphan data; a clock pointing at a missing Stint would break `useStint`. Stopping or discarding the live Stint is the Stint bar's job (feature 17). Runner up: keep the tasks as backlog tasks (no MVP precedent, and nothing to show them in yet).
- **A new task takes the Stint's project** at creation and keeps its own project after that, as the MVP's tasks inside a Stint do. Runner up: no project (loses the tint when the task later moves out, feature 20).
- **Title saving**: the text as typed, `''` saves `null`, `maxLength` 80 (the MVP limit, and the Stint bar shows the name in feature 17). Runner up: trim on save (eats a trailing space while you type a second word).
- **Placeholder `Name this Stint`** (the MVP wording). Runner up: `untitled` as on the event popup.
- **Task counts come from one pure selector.** `selectStintTaskCounts(items)` returns a `ReadonlyMap<stintId, { done, total }>`; `useStintTaskCounts()` wraps it in `useMemo`. The week grid hands each `DayColumn` plain counts for its own Stints, so a minute tick still renders only the live column. Runner up: `useStintTasks(id)` per block (a store subscription per Stint).
- **Opening is widened through one lookup.** `findEvent` stays as it is (two stories and `ItemPopup.stories.tsx` read its `EventItem` result); a new `findStint(id)` returns a Stint, and `findPopupItem(id)` returns `findEvent(id) ?? findStint(id)`. `useItemPopup` switches to `findPopupItem` (feature 16 widens it again). The host's `switch` renders `StintPopup` for `stint`. Runner up: widen `findEvent` itself (breaks its typed callers).
- **Pending text is committed on unmount, guarded.** The add line commits in its `onBlur`; a task line removes itself when focus leaves the whole line (`relatedTarget` outside the line). Because closing unmounts the popup before a blur is guaranteed, both also commit in an effect cleanup that reads the latest state from a ref, but only when the user changed something in this popup (a dirty flag per line), so React `StrictMode`'s mount, cleanup, mount in development never adds or removes anything. `addStintTask` does nothing when the Stint is gone and `updateTask` does nothing when the task is gone, so a commit that lands after `Delete Stint` writes nothing. Runner up: commit on blur only (text typed then `Escape` would be lost).
- **The live focused value comes from one small component.** Hooks cannot be called conditionally, so the popup renders a `LiveStintFacts` child only for a running or paused Stint; it calls `useStint()` and `useMinuteNow()` and renders the focused and time cells. A finished Stint renders plain cells and never reads the clock. Runner up: read the clock in `StintPopup` always (a finished Stint's popup would render every minute).
- **One producer for Stint labels.** `stintFacts` in `src/lib/calendar-item.ts` makes every focused and tasks label and spoken text, for the block, the month row, the name and the popup cells; `labels.ts` in the popup only adds the time range. Runner up: separate popup label helpers (the `22m/50m` texts would drift).
- **Week plumbing.** `LiveColumn` in `WeekGrid.tsx` (the only part that reads the minute clock) computes `focusedMinutes(live.clock, now)` and passes `liveFocusedMin` and `livePlannedMin` to `DayColumn` next to `liveEndMin`. `WeekGrid` calls `useStintTaskCounts()` once and builds, in a `useMemo` over the counts and the day map, one plain `Readonly<Record<stintId, { done, total }>>` per day holding only that day's Stints, passed to `DayColumn` as `stintCounts`. A tick changes no record, so finished columns stay memoized. Runner up: pass the whole map to every column (any change to any Stint's tasks renders every column, and so does an unrelated tick if the map were rebuilt).
- **Month plumbing.** `MonthGrid` calls `useStintTaskCounts()` once and passes the counts down through `DayCard` and `DayPopover` to `ItemRow`, next to the existing `liveId` and `liveStatus`. Runner up: `ItemRow` reads the hook itself (a store subscription per row).
- **Keystrokes save straight to the store**, as the event title does today (spec 0010): no local draft, no debounce. Every keystroke renders the grid again in memory, which is cheap on fixtures; Phase 3 batches writes before they reach the network. Runner up: a local draft per field written on blur (diverges from the event popup and from AC-9's "the grid shows it at once").

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (Figma `overlay-stint`, `2618:2362`): 360 wide, `PopupShell` p 6, gap 6. Header 36 tall: the 20 Stint mark at 10, gap 8, the title field filling the space, then heart (36, outline), `⋯` and close (ghost), gap 4. Tasks box: `rounded-12` with the `subtle` surface and p 10 (Figma frame 346 by 230 for 7 lines), lines 28 tall with a gap of 2, each line `rounded-8` on `muted` with a 14 icon at 6 and text at 26 (`text-13`). Notes area as in spec 0010 (about 128 tall in Figma, grows to about 160, then scrolls). Bottom row 36 tall, three outline cells with gap 6 (Figma 103, 103 and 128 wide), 16 icons and `text-13` labels. Block chips: `MetaChip` (20 tall, 12 icons) at bottom 4 and left 4, gap 2.

**Data model sketch** (no new entity and no new field; spec 0004's model already holds everything):

| Entity | Fields used here | Notes |
|---|---|---|
| `StintItem` | `title: string \| null`, `notes: RichText \| null`, `projectId`, `focusedMin`, `status`, `startMin`, `endMin: Minutes \| null`, `placement: DayPlacement` | written: `title`, `notes`, `projectId`; read only: the rest |
| `TaskItem` placed in a Stint | `placement: { kind: 'stint', stintId }`, `startMin: null`, `text`, `done`, `order`, `projectId` | one Stint has 0 to N tasks (1:N through `placement.stintId`); written: `text`, `done`; added and removed |
| `StintClock` (session store) | `stintId`, `plannedMin: number \| null`, `startedAt`, `pausedAt`, `pausedMs` | read only here; feature 17 writes it |
| task counts (derived, never stored) | `{ done: number, total: number }` per Stint id | from the tasks placed in each Stint |

Fixtures: the default fixture already has finished Stints with and without tasks (`stint-done-tasks` with 3 done tasks, `stint-done-2` with none and no project), and the `runningStint` and `pausedStint` scenarios hold the live Stint with tasks and a 50 minute timecap. Add one named scenario, `stintDetails` in `fixtures/scenarios.ts`: the default fixture plus 9 more tasks on `stint-done-tasks` (12 in all, a mix of done and open, for `LongTaskList` and a partial count), and `stint-done-3` moved to the deleted project `proj-archive` (for `DeletedProject`). `checkFixture` gains two rules: every task placed in a Stint points at a Stint that exists, and every running or paused Stint is the clock's Stint. No migration (Phase 1 stores nothing).

**State transitions**:
- Stint look: `finished` → finished look; `running` → running look; `paused` → paused look. This feature never changes `status` (feature 17 does).
- Task: added (`Enter` or leaving the add line with text) → edited (`text`, `done` any number of times) → removed (blank text on leaving its field or on close, or the Stint deleted).
- Stint: exists → deleted (`Delete Stint`, finished only), its tasks with it.
- Popup: the event popup's states (spec 0010), now also opened for Stints.

**Interface surface** (no network API; the components, hooks, actions and pure functions this adds or changes):

| Name | Kind | Inputs | Output | Where used | Notes |
|---|---|---|---|---|---|
| `selectStintTaskCounts` | pure (`src/data/stint.ts`) | `items` | `ReadonlyMap<string, { done, total }>` | `useStintTaskCounts` | counts tasks with `placement.kind === 'stint'` by `stintId` |
| `useStintTaskCounts` | hook (`src/data/hooks.ts`) | | the map | week grid, month grid, Stint popup | `useMemo` over `items` |
| `applyStintPatch` | pure (`src/data/stint.ts`) | `stint`, `patch: StintPatch` | `StintItem` | `updateStint` | `StintPatch = Partial<Pick<StintItem, 'title' \| 'notes' \| 'projectId'>>`; `''` title to `null`; textless notes to `null`; same object when nothing changes |
| `updateStint` | store action (`src/data/actions.ts`) | `id`, `patch` | `void` | Stint popup | unknown id or another type does nothing |
| `buildStintTask` | pure (`src/data/stint.ts`) | `stint`, `existingTasks` (from `selectStintTasks`), `text`, `id` | `TaskItem \| undefined` | `addStintTask` | trims; blank gives `undefined`; `order` is the highest existing order plus 1000 (1000 for the first); `done: false`, `startMin: null`, the Stint's `projectId` |
| `addStintTask` | store action | `stintId`, `text` | the new id, or `undefined` | Stint popup | does nothing and returns `undefined` when the Stint is gone or the text is blank; id from `crypto.randomUUID()` |
| `applyTaskPatch` | pure (`src/data/tasks.ts`) | `task`, `patch: TaskPatch` | `TaskItem` | `updateTask` | `TaskPatch = Partial<Pick<TaskItem, 'text' \| 'done'>>`; text as typed |
| `updateTask` | store action | `id`, `patch` | `void` | Stint popup, later feature 16 | unknown id (a task already removed) or another type does nothing |
| `deleteItem` | store action (changed) | `id` | `void` | popups | a Stint also removes every task placed in it; a Stint whose `status` is not `finished`, or that `clock.stintId` names, is refused (nothing changes) |
| `findStint` | read (`src/data/actions.ts`) | `id` | `StintItem \| undefined` | `findPopupItem` | the Stint with that id, read at the moment of a click |
| `findPopupItem` | read (`src/data/actions.ts`) | `id` | `EventItem \| StintItem \| undefined` | `useItemPopup` | `findEvent(id) ?? findStint(id)`; `findEvent` itself is unchanged |
| `stintFacts` | pure (`src/lib/calendar-item.ts`) | `item: StintItem`, `counts: { done, total } \| undefined`, `live?: { focusedMin: number, plannedMin: number \| null }` | `{ tone, focusedLabel, focusedSpoken, tasksLabel, tasksSpoken }` | `DayColumn`, month `ItemRow`, Stint popup | `tone` from `item.status` (`finished`, `running`, `paused`); live focused texts only when `live` is given (the month and a missing clock give none); finished focused texts only when `focusedMin > 0`; tasks texts only when `total > 0`; each `undefined` when it does not apply (AC-1 to AC-3, AC-6, AC-13) |
| `itemAccessibleName` | pure (changed) | adds `stint?: StintFacts` | `string` | both grids | order: type, title, time, state, focused, tasks, project (AC-6) |
| `showsBlockChips` | pure (`src/lib/time-grid.ts`) | block height px | `boolean` | `DayColumn` | `height >= 48` |
| `CalendarBlock`, `CalendarRow` | components (changed, `src/ui/calendar-item/`) | both add `tone?: 'default' \| 'running' \| 'paused'` and `titlePrefix?: string`; only the block adds `chips?: ReactNode` | | grids | `running`: `bg-inverse text-inverse-foreground`, selected ring `inverse-foreground`; `paused`: `bg-muted`, `foreground-tertiary` text, `icon` gray mark; tone overrides `tint` |
| `TaskCheckbox` | component (new, `src/ui/`) | `checked`, `onCheckedChange`, `aria-label` or `aria-labelledby`, `className` | | Stint popup, later feature 16 | `button role="checkbox"`, `square-placeholder` / `square-check`, `Space` and click toggle |
| `ItemPopup` | component (changed) | | | `App` | the `stint` case renders `StintPopup` |
| `StintPopup` | component (new, `src/features/item-popup/stint/`) | `stint`, `open`, `getAnchor`, `focusTitle`, `onClose`, `onPressOutside`, `returnFocus` | | `ItemPopup` | AC-8 to AC-16; never reads the clock itself |
| `LiveStintFacts` | component (new, same folder) | `stint`, `counts` | | `StintPopup`, only for a running or paused Stint | calls `useStint()` and `useMinuteNow()`; renders the focused and time cells from `stintFacts` and `stintRangeLabel` (AC-13) |
| `StintTaskList` | component (new, same folder) | `stint` | | `StintPopup` | reads `useStintTasks(stint.id)`; lines, add line, dirty flags and guarded commits on blur and unmount (AC-10, AC-11) |
| `stintRangeLabel` | pure (`src/features/item-popup/stint/labels.ts`) | the Stint | `{ label, spoken }` | `StintPopup`, `LiveStintFacts` | `09:00 - 09:50` and `09:00 to 09:50`; `10:05 - now` and `from 10:05` when not finished (AC-13) |
| `useItemPopup` | hook (changed) | | | `App` | `findPopupItem` in place of `findEvent` |
| `LiveColumn`, `DayColumn` | components (changed, `src/features/week-grid/`) | `DayColumn` adds `liveFocusedMin: number \| undefined`, `livePlannedMin: number \| null`, `stintCounts: Readonly<Record<string, { done, total }>>` | | `WeekGrid` | `LiveColumn` computes `focusedMinutes(live.clock, now)`; `WeekGrid` builds the per day records in a `useMemo` |
| `DayCard`, `DayPopover`, `ItemRow` | components (changed, `src/features/month-view/`) | add `stintCounts` (the map from `MonthGrid`) | | `MonthGrid` | `ItemRow` builds `stintFacts` without `live` |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| draw a Stint | state tone | `item.status`, and `useStint()` (week: the live column's `liveStatus`) for the live one |
| draw a Stint | fill for a finished one | `tintOf(item.projectId, projects)` (spec 0006) |
| draw a Stint | finished focused chip | `item.focusedMin` through `formatLength`, hidden at 0 |
| draw a Stint | live focused chip | `focusedMinutes(live.clock, now)` computed in `LiveColumn`, passed as `liveFocusedMin`, plus `livePlannedMin` (`clock.plannedMin`) |
| draw a Stint | tasks chip | week: the column's `stintCounts[item.id]`; month: the counts map from `MonthGrid`; hidden when missing or `total` is 0 |
| draw a Stint | whether chips show | the block height from `layoutDay`, `showsBlockChips(height)` |
| draw a Stint | paused prefix | the literal `(paused) ` when the tone is `paused` |
| name a Stint | focused and tasks parts | `stintFacts` (month live: no focused part) |
| open | which item and its type | `onOpenItem`'s `id`, `findPopupItem(id)` |
| open | dialog name | `stint.title`, `untitled` when blank |
| open | title field value | `stint.title ?? ''` |
| open | task lines | `useStintTasks(stint.id)` (sorted by `order`) |
| open | focused cell | finished `stint.focusedMin`; running or paused: `LiveStintFacts` from `useStint()?.clock` and `useMinuteNow()`, `0m` when the clock is missing |
| open | tasks cell | `useStintTaskCounts().get(stint.id)`, `0/0` when missing |
| open | time cell | finished `formatMinutes(startMin)` and `formatMinutes(endMin)`; live `formatMinutes(startMin)` and the literal `now` |
| open | heart | `stint.projectId`, as spec 0010 |
| open | delete enabled | `stint.status === 'finished'` |
| edit title | stored title | the field's value as typed; `''` to `null` |
| edit notes | stored notes | `editor.getJSON()`; `null` when textless |
| pick project | `projectId` | the picked project's id, or `null` |
| check a task | `done` | the checkbox's new state |
| edit a task | `text` | the field's value as typed |
| remove a task | which task | the line's task id, when the line is dirty and its text trims to empty as focus leaves the line or on unmount |
| add a task | `text`, `order`, `projectId`, `id` | the add line trimmed; highest order in `selectStintTasks` plus 1000; `stint.projectId`; `crypto.randomUUID()`; nothing when the Stint is gone |
| delete | removed items | the Stint id and every task with `placement.stintId` equal to it; refused when not `finished` or named by `clock.stintId` |
| delete | where focus goes | the opened date's column or card (spec 0010) |

**Key invariants**:
- A task placed in a Stint always points at a Stint that exists; deleting a Stint removes its tasks in the same write.
- The clock's `stintId` always names an existing, not finished Stint; `deleteItem` never removes it.
- A Stint's task count is derived from the tasks, never stored.
- Live focused time is derived from the clock, never stored (spec 0004); only the live column and an open live popup read the minute clock.
- Running and paused fills never depend on the project.
- Edits never mutate: the array is new, only the changed item is a new object.
- The grids never import the item popup feature or the store; `App` connects them. `src/ui` parts take display props, never an `Item`.

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. Titles and task text render as text; notes go through TipTap's schema (spec 0010), never as raw HTML.

**Critical test scenarios** (each maps to an acceptance criterion):
- Finished look: a 50 minute Stint with 47 focused and 1 of 3 tasks done shows `47m` and `1/3`; a 0 focused planned Stint shows no focused chip; a 30 minute block shows no chips; a project Stint takes its tint, verifies **AC-1**, **AC-5**
- Live look: on `runningStint` the block is black with `25m/50m`; advance the fake clock a minute, the chip reads `26m/50m` and a render counter shows other columns did not render; on `pausedStint` the block is gray with `(paused) ` and the chip does not move, verifies **AC-2**, **AC-3**
- Month: the running row is black, the paused row gray with the prefix, a finished row unchanged, verifies **AC-4**
- Names: each state's accessible name reads as AC-6 in the week and in the month, verifies **AC-6**
- Happy path, popup: click a finished Stint, the popup opens beside it with the title focused; rename it, the block shows the new name; check a task, the block chip goes from `1/3` to `2/3`; add a task with `Enter`, it appears last and the chip reads `2/4`, verifies **AC-7**, **AC-9**, **AC-10**, **AC-11**
- Pending text: type in the add line then press `Escape`, the task is added; clear a task's text and click outside, it is removed; clear a task's text and `Shift+Tab` to its own checkbox, it stays; open and close a popup in `StrictMode` without typing, nothing is added or removed; type in the add line then `Delete Stint`, no task is left behind, verifies **AC-10**, **AC-11**, **AC-17**
- Create flow: create a Stint from an empty slot, its popup opens with `Name this Stint` focused; type a name, verifies **AC-7**, **AC-9**
- Switch: with an event popup open, click a Stint, the Stint popup opens with its title focused; click the event back, verifies **AC-7**
- Live popup: open the running Stint, the cells read `25m/50m`, the task count and `10:05 - now`; the focused cell moves on the next tick; `Delete Stint` is disabled, verifies **AC-13**, **AC-15**
- Delete: `Delete Stint` on a finished Stint with tasks removes it and its tasks, focus moves to the day, verifies **AC-15**, **AC-17**
- Keyboard: `Tab` walks title, heart, `⋯`, close, each checkbox and text, add line, notes; `Space` on a checkbox toggles it; `W` with focus in the popup does nothing, verifies **AC-16**
- Purity (unit): `applyStintPatch`, `buildStintTask` (blank, trim, order), `applyTaskPatch`, `selectStintTaskCounts`, `stintFacts` for every state, `deleteItem` cascading and refusing the live Stint, `checkFixture` catching an orphan task, verifies **AC-6**, **AC-11**, **AC-15**, **AC-17**
- Auth/permission: not applicable (no accounts in Phase 1).

**Files** (target layout):

| File | Role |
|---|---|
| `src/data/stint.ts` (+ test) | `selectStintTaskCounts`, `applyStintPatch`, `buildStintTask`, `StintPatch` |
| `src/data/tasks.ts` (+ test) | `applyTaskPatch`, `TaskPatch` |
| `src/data/actions.ts`, `hooks.ts`, `index.ts`, `fixtures/check-fixture.ts`, `fixtures/scenarios.ts` | `updateStint`, `addStintTask`, `updateTask`, the `deleteItem` cascade and guard, `findStint`, `findPopupItem`, `useStintTaskCounts`, the orphan task and live clock rules, the `stintDetails` scenario |
| `src/lib/calendar-item.ts` (+ test), `src/lib/time-grid.ts` (+ test) | `stintFacts`, the name parts, `showsBlockChips` |
| `src/ui/calendar-item/CalendarItem.tsx` (+ stories) | `tone`, `titlePrefix`, `chips` |
| `src/ui/TaskCheckbox.tsx` (+ stories) | the shared checkbox |
| `src/features/week-grid/DayColumn.tsx`, `WeekGrid.tsx` (`LiveColumn`), `src/features/month-view/ItemRow.tsx`, `DayCard.tsx`, `DayPopover.tsx`, `MonthGrid.tsx` (+ stories) | pass the Stint look, counts and names |
| `src/features/item-popup/stint/` (`StintPopup.tsx`, `LiveStintFacts.tsx`, `StintTaskList.tsx`, `labels.ts` + test, stories) | the Stint body |
| `src/features/item-popup/ItemPopup.tsx`, `src/app/useItemPopup.ts`, a new `src/app/StintPopupFlow.stories.tsx` | the switch, the lookup, flow stories (`EventPopupFlow.stories.tsx` and `ItemPopup.stories.tsx` keep using `findEvent`, unchanged) |
| `design.md` | a short note on the three Stint looks and the Stint popup |

## Build plan

Ordered for the Facade approach: the in memory writes and the pure Stint helpers come first because both the grid look and the popup read them; then the look on the grids (visible on fixtures straight away); then the popup body in stories; and last the wiring and the full flow.

1. **Stint and task data.** `selectStintTaskCounts` and `useStintTaskCounts`; `applyStintPatch` and `updateStint`; `buildStintTask` and `addStintTask`; `applyTaskPatch` and `updateTask`; `deleteItem` removing a Stint's tasks and refusing a live Stint; `findStint` and `findPopupItem` beside the unchanged `findEvent`; the orphan task and live clock rules in `checkFixture`; the `stintDetails` scenario; unit tests for each, including add and update after a delete doing nothing. Satisfies **AC-9**, **AC-10**, **AC-11**, **AC-15**, **AC-17**
2. **The three looks on the grids.** `stintFacts` and the name parts in `src/lib/calendar-item.ts`, `showsBlockChips`; `CalendarBlock` and `CalendarRow` gain `tone`, `titlePrefix` and `chips` (with the running selected ring); `LiveColumn` passes `liveFocusedMin` and `livePlannedMin`, `WeekGrid` passes per day `stintCounts`, and `MonthGrid` passes the counts down to `ItemRow`; state stories with a11y checks and a render count check that the tick still touches only the live column. Satisfies **AC-1** to **AC-6**, **AC-18**
3. **The Stint popup body.** `TaskCheckbox` in `src/ui/`; `StintPopup` with the header (Stint mark, title, `ProjectHeart`, `⋯` with `Delete Stint`, close), `StintTaskList` (lines, add line, `Enter` moves, removal when focus leaves a line, dirty flags and guarded commits on unmount), the shared `RichTextField`, and the read only bottom row (`LiveStintFacts` for a live Stint, `stintFacts` and `labels.ts` tested); stories on fixtures for every popup state in AC-18. Satisfies **AC-8** to **AC-16**, **AC-18**
4. **Wire it and prove the flow.** The `stint` case in `ItemPopup`; `findPopupItem` in `useItemPopup`, so Stints open from both grids and the day popover and new Stints from the create menu open their popup; flow stories with play functions for open, switch with an event, rename, tasks, delete and the live popup tick; the `design.md` note. Satisfies **AC-7**, **AC-13**, **AC-15**, **AC-16**, **AC-18**

## Consequences

**Positive**:
- The running and paused Stint finally read as live on the grid, which feature 17's bar and feature 30's timer build on with no look work left.
- The Stint's own to do list works end to end on fixtures, and `updateTask` and `TaskCheckbox` are ready for feature 16's tasks and routines.
- The popup host from spec 0010 proves it takes a second body with only a new `case` and a widened lookup.
- The chips and the richer names make focus time visible without opening anything, for sighted and screen reader users alike.

**Negative / tradeoffs**:
- A finished Stint's focused time and times cannot be corrected yet (feature 30); a Stint made from the grid stays at its default hour until feature 20 or 30.
- Durations read `1h20m` where Figma draws `1.33h`; a reviewer comparing to Figma will see the difference (recorded on purpose).
- Removing a task by clearing its text is easy to miss for someone new, and there is no undo (in memory, Phase 1).
- Long task text scrolls inside a one line field instead of wrapping as in the MVP.
- Any data change renders every day column again (as today); only the minute tick is kept narrow.
- `itemAccessibleName` and the shared item parts change signature, so their tests and stories from specs 0006 and 0007 change with them.

**Neutral**:
- `findEvent` is renamed `findPopupItem` and returns Stints too; feature 16 widens it again.
- No data model change: everything this feature writes already exists in spec 0004's model.
- `deleteItem` now knows about Stints and the clock.

## Follow-up

- [ ] Feature 30: correcting a finished Stint's focused time and start and end in this popup, with the MVP rules (no future end, at most 16 hours, no crossing midnight in v2).
- [ ] Feature 17: the Stint bar's stop and discard, which are the only ways to end or remove the live Stint; enable `Delete Stint` for it only through that flow.
- [ ] Reordering a Stint's tasks by dragging (the MVP grip), with feature 20's drag work.
- [ ] Wrapping long task text in the popup (an auto growing field), if one line fields prove too tight.
- [ ] Undo, or a confirm, for `Delete Stint` and for removing a task, before Phase 3 makes data real (joins the existing delete follow up from spec 0010).
- [ ] Ask the designer whether Figma's decimal hours (`1.33h`) should change to match `formatLength`, so design and build agree.
- [ ] Feature 16: reuse `TaskCheckbox` and `updateTask` for grid tasks and routines, and widen `findPopupItem` and the `ItemPopup` switch.
