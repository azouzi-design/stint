# 0012. Task, routine, process and reminder rows, and their popups

**Date**: 2026-12-16
**Status**: In Progress

## Summary

The small items on the calendar now look and behave like Figma. A task or routine row has a checkbox you click to check it off right on the grid, a routine shows its repeat chip (`D` `W` `M`), a process shows its percentage, and a routine or process you asked to be reminded of shows a bell. Clicking any of these rows (or a note, or a reminder) opens its own popup: a one line text popup for a task, a repeat picker for a routine, a progress slider for a process, a message and time for a reminder, and a title and body for a note. You can also create a reminder from the grid's create menu. Like the rest of Phase 1, it all runs on fixtures and nothing is saved past a reload; making reminders actually ring is feature 31.

## Requirements

**User stories**:
- As someone planning my week, I want to check off a task or today's routine straight on the grid, so that ticking things off takes one click and never opens anything.
- As someone with habits, I want each routine to show how often it repeats and to change that in a small popup, so that I can adjust a routine without recreating it.
- As someone with long running work, I want each process to show how far along it is and to drag that percentage in its popup, so that my progress is visible every day it carries over.
- As someone who forgets things, I want a reminder item with a message and a time, and a bell on the routines and processes I want reminding of, so that I see what will ping me and when.
- As someone who just made a task, note or reminder from the grid, I want its popup to open with the text ready to type, so that naming it is one step.
- As a keyboard or screen reader user, I want every check, repeat, percentage and reminder reachable from the keyboard and spoken in each row's name, so that nothing depends on seeing a chip or clicking a small box.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: A task row (week grid, month card and month day popover alike) draws, in its 14 icon slot, a `TaskCheckbox` (spec 0011): `square-placeholder` when open, `square-check` when done. A done task's text is struck through in `foreground-tertiary`. A click on the checkbox toggles `done` at once and does nothing else: it does not select the row, open a popup, close an open popup, or open the create menu. The checkbox is out of the Tab order (`tabIndex -1`), is a `role="checkbox"` with `aria-checked`, is labelled `Done: <text>` (`Done: untitled` when blank), and has a 24 px pointer target.
- **AC-2**: A routine row draws the same checkbox as AC-1 (toggling only that day's copy) and, at its right edge, a `MetaChip` in the `default` tone with the `repeat` 12 icon and the letter `D`, `W` or `M` for daily, weekly or monthly. Checking a copy that was only generated stores it as a copy of its rule with `done: true`; unchecking keeps it stored with `done: false`. No other copy changes.
- **AC-3**: A process row draws, in its icon slot, `loader` below 100% and `circle-check` at 100% (a plain icon, not a control), its text struck through in `foreground-tertiary` at 100%, and at its right edge a `MetaChip` with the percentage only (`12%`, `100%`, no icon).
- **AC-4**: A routine or process whose `remind` is true shows a bell chip after its other chip: a `MetaChip` holding only the `bell-2` 12 icon. A task never shows one in this feature.
- **AC-5**: A reminder row draws the `bell-2` icon, its message (or `Reminder` in `foreground-tertiary` when the message is empty or only spaces), and at its right edge its time (`14:30`, `formatMinutes`) as `text-12` in `foreground-tertiary`, with no chip.
- **AC-6**: Chips and the reminder time never shrink: the title truncates first. Chips sit 2 apart and 2 from the row's right edge, inside the row button, hidden from screen readers (their meaning is in the name, AC-7). When the row is narrower than 112 px (a deep overlap level, or a narrow window) the chips and time hide, by a CSS container query, and the title keeps the room. Rows keep the visible focus glow and selected ring of spec 0006, and every text, icon and chip passes WCAG AA contrast on every project tint (checked by the Storybook a11y addon).
- **AC-7**: Each row's accessible name follows spec 0011's order, each part only when it applies: task `Task, Buy milk, 10:00, done, Home`; routine `Routine, Stretch, 08:00, done, daily, reminder on, Home` (the repeat part is `daily`, `weekly` or `monthly`); process `Process, Move flat, 09:00, 62%, reminder on`, and at 100% `Process, Move flat, 09:00, 100%, done`; reminder `Reminder, Call the bank, 14:30, Home`, and a blank reminder `Reminder, 14:30`. A blank task, routine or process says `untitled`. The project part is the project's name, left out with no project or a deleted one (as today). Checking or unchecking changes the name at once.
- **AC-8**: A click on a task, routine, process, reminder or note row (or `Enter` on a focused one), in the week grid, a month card or a month day popover, opens that item's popup with exactly the placement, switching, scrolling, dismiss and focus return rules of spec 0010 AC-1 and AC-12 (one item popup at a time; a click on another item opens that one's popup). A process shown on several days opens beside the row that was clicked. A task, note or reminder made from the create menu (spec 0009) opens its popup straight away with its text field focused (the message field for a reminder).
- **AC-9**: The task popup matches Figma `Frame 64` (`2618:2652`): `w-popup-md` (360), the `PopupShell` surface with no header row (spec 0010's `header: 'hidden'`), holding one 38 tall `rounded-8` line on `muted` with a `TaskCheckbox` at 11 and a text field after it (`text-13`, labelled `Task`, placeholder `Name this task`, at most 200 characters). The dialog is named `Task, <text>` (`Task, untitled` when blank). The text field takes focus on open, caret at the end. Each keystroke saves the text as typed; the checkbox saves `done` at once and the row follows. `Enter` in the field closes the popup with reason `escape` (focus back on the row). A task whose text you edited to empty or only spaces in this popup is removed when the popup closes; a task you did not edit is never removed. When that removal happens on `Enter`, `Escape` or the popup losing its item, the popup deletes the task first and closes with reason `delete` (focus to the day's column or card, since the row is gone); on a click outside it is removed as the popup unmounts and focus stays where you clicked.
- **AC-10**: The routine popup matches Figma `overlay-routine` (`2618:2713`): `w-popup-sm` (280); a header with a `TaskCheckbox` (where Figma draws the `repeat` icon; it toggles this copy), the title field (`text-14 font-semibold`, labelled `Routine`, placeholder `Name this routine`, at most 200 characters), then `⋯` and close; and below, a `SegmentedControl` labelled `Repeats` with `Daily`, `Weekly`, `Monthly`. The dialog is named `Routine, <text>` (`Routine, untitled` when blank). The title field takes focus on open (the checkbox before it is still first in Tab order, AC-18). An empty title saves `''` and the row shows `untitled`; a routine is never removed by clearing its text.
- **AC-11**: Every change to a routine's text, repeat or reminder in its popup applies to the opened copy and every later copy; earlier copies keep what they had. The opened copy keeps its id, so the popup stays open on it, and typing many letters splits the routine at most once. A text or reminder change never moves a copy: later copies stay on the same days (a monthly routine on the 31st stays on the 31st even when edited from its 30 November copy). Changing the repeat restarts the routine from the opened copy's date: weekly lands on that weekday, monthly on that day of the month (clamped in short months, spec 0004 AC-4), and later stored copies that the new repeat no longer schedules are dropped. Checking a copy (AC-2) still changes that copy only.
- **AC-12**: The routine `⋯` menu holds, in order: `Remind me` (a checkbox menu item with the `bell-2` icon, checked when `remind` is on, applied as in AC-11), `Stop repeating` (`arrows-repeat`; copies after the opened copy's date disappear and this and earlier ones stay; the popup stays open on the opened copy; enabled when the routine has no end or ends later, disabled when it already ends on that date), and `Remove this day` (`trash-can`; removes only the opened copy, which is never generated again, then closes the popup with reason `delete` and moves focus to the day's column or card as spec 0010 does).
- **AC-13**: The process popup matches Figma `overlay-process` (`2618:2698`): `w-popup-sm` (280); a header with the 18 process icon (`loader`, or `circle-check` at 100%), the title field (labelled `Process`, placeholder `Name this process`, at most 200 characters, `''` allowed), then `⋯` and close; and below, a progress row: a `Slider` from 0 to 100 in steps of 1 (labelled `Progress`, spoken as `62%`; arrow keys move by 1, `Page Up` and `Page Down` by 10, `Home` and `End` to 0 and 100) and the value `62%` at its right in `text-13`. The dialog is named `Process, <text>` (`Process, untitled` when blank). The title field takes focus on open.
- **AC-14**: Each slider change saves `progress` at once and the row's chip and icon follow. Reaching 100 sets `doneOn` to the later of today and the process's start day; any value below 100 clears `doneOn` (the process reopens and carries over again, spec 0004 AC-5). Neither change ever hides the row the popup was opened from (a process only shows up to today, or on its start day, and `doneOn` is never earlier than either), so the popup stays open while you drag. The process `⋯` menu holds `Remind me` (as in AC-12) and `Delete process` (`trash-can`; removes the process from every day, closes with reason `delete`).
- **AC-15**: The reminder popup matches Figma `Reminder` (`2618:2731`): `w-popup-sm` (280); a header with the 18 `bell-2` icon and the fixed word `Reminder`, then `⋯` and close; a message field (multi line, about 64 tall, labelled `Message`, placeholder `Reminder message (optional)`, at most 200 characters, each keystroke saves the text as typed, `''` allowed); and a time control (`TimeSelect`, `clock` icon, labelled `Time`, every 15 minutes from `00:00` to `23:45` plus the current value when it is off that grid). Picking a time moves the reminder on the grid at once. The message field takes focus on open. The `⋯` menu holds `Delete reminder` (`trash-can`, closes with reason `delete`). The dialog is named `Reminder, <message>` (`Reminder, <time>` when the message is blank).
- **AC-16**: The note popup (no Figma frame; built from the event popup's parts) is `w-popup-md` (360): a header with the 18 `text-edit` icon, the title field (labelled `Title`, placeholder `Name this note`, at most 200 characters, `''` allowed), the heart (spec 0010 AC-10, setting the note's project), `⋯` with `Delete note`, and close; then the shared `RichTextField` (placeholder `Write a note`, labelled `Note`) saving the note's `body`, a textless body saving an empty document. The grid's note shows the new title and first line at once.
- **AC-17**: The create menu (spec 0009) gains a fifth row after Event: `create Reminder` with the `bell-2` icon and the key `R`. It makes a reminder at the clicked time on the clicked day with an empty message and no project, and opens its popup (AC-8).
- **AC-18**: Every control in these popups is reachable by `Tab`, in this order: task: checkbox, text; routine: checkbox, title, `⋯`, close, repeat; process: title, `⋯`, close, slider; reminder: `⋯`, close, message, time; note: title, heart, `⋯`, close, body. While a popup is open the app shortcuts never fire (the `item-popup` scope, spec 0010 AC-13).
- **AC-19**: Every edit replaces the items or rules array in the data store with a new one in which only the changed objects are new; nothing is mutated and nothing is written to any storage (a reload shows the fixtures again). After any sequence of edits, `checkFixture` over the store's data (a `Fixture` built from the data store's `projects`, `items`, `rules` and `emptyDays` and the session store's `clock`, as spec 0011's tests do) reports no problem, the `emptyDays` rule aside (it is a promise about the fixtures, not about later edits): every stored routine copy is scheduled by its rule and matches its rule's text, repeat and remind; every rule's `anchorDate`, when set, is on or before its `startDate`; every process has `doneOn` set exactly at 100 and never before its start day.
- **AC-20**: Stories cover the rows (`TaskOpen`, `TaskDone`, `RoutineDaily`, `RoutineWeeklyWithBell`, `RoutineMonthlyDone`, `ProcessOpen`, `ProcessDone`, `ProcessWithBell`, `Reminder`, `ReminderBlank`, `NarrowRow`, each project tint) in the week grid and the month view, and each popup on fixtures (`TaskPopup`, `TaskPopupDone`, `RoutinePopup`, `ProcessPopup`, `ProcessPopupDone`, `ReminderPopup`, `ReminderPopupBlank`, `NotePopup`, `NearRightEdge`, `NearBottomEdge`), plus App flow stories on `STORY_NOW` for check off on the grid, each popup's edits, the routine split, delete and create Reminder. Play functions check AC-1 to AC-5, AC-7 to AC-18, and every story passes the Storybook a11y check.

## Decision

**Chosen option**: Option 1: give the shared calendar row a checkbox slot, a trailing chips slot and a done look; map each item to those props in one pure helper; add four bodies (task, routine, process, reminder) plus a note body to the existing item popup host; and add small typed actions in `src/data`, with routine edits done by a pure rule split.

**Implementation skills**: `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the `Slider` and the checkbox menu item) · `tiptap` (`ueberdosis/tiptap`, `.claude/skills/tiptap/`, the note body reused as is) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`, the row slots) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`, keeping row renders cheap) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (each with the runner up; this ran unattended, so each takes the recommended pick):
- **Design source is Figma**, file `XdMqWjEsKmr3gcvzPFwuHX`: rows in `Calendar Items by type` (`2617:670`: task `2617:1211` and `2617:1205`, routines `2617:1293`, `2617:1300`, `2617:1307`, processes `2617:1316` and `2617:1324`, note `2617:1343`), the task text popup `Frame 64` (`2618:2652`, in `Edit element` `2618:2165`), and `overlays` (`2615:14320`: `overlay-process` `2618:2698`, `overlay-routine` `2618:2713`, `Reminder` `2618:2731`). Read exact values with the Figma MCP at build time; Figma wins on sizes and colors, this spec wins on behavior. Runner up: `design.md` alone (it lists the popup widths but no layout).
- **One popup per item, opened from its row.** Figma draws a text popup and three value popups but no rule for which opens when. Every row opens exactly one popup, and the popup for a routine or process puts the text in its header title field (as the event and Stint popups do), so you never need two popups for one item. Runner up: the row text opens the text popup and each chip opens its value popup (several small buttons per 20 px row, a second Tab stop per chip inside the grid's roving focus, and no keyboard path to the chips).
- **Check off on the grid by pointer; by keyboard in the popup.** The grid checkbox is a sibling of the row button (a control cannot sit inside a button), kept out of the Tab order so the grid's one Tab stop per item (spec 0006) holds; keyboard users press `Enter` and check off in the popup, where the checkbox is the first control. Runner up: `Space` on a focused row toggles it (a button that does two different things on `Enter` and `Space`, which screen readers do not announce).
- **How the grid checkbox stays quiet.** It carries `data-row-check`. Its `onPointerDown` calls `preventDefault` so focus and the grid's roving Tab stop do not move. The column's empty click handler already ignores clicks inside any `button`, so the create menu stays shut. `PopupShell` gains `ignoreOutside?: string`, a selector whose matches neither count as a press outside nor a focus outside (checked in Radix's `onPointerDownOutside` and `onFocusOutside`); `ItemPopup` passes `[data-row-check]`. `useItemPopup`'s capture `pointerdown` listener skips `[data-row-check]` too, so it never sets its swallow flag. Runner up: stop propagation in React (Radix listens on the document, so it would still close).
- **The host resolves the opened item before guessing its kind.** `ItemPopup` reads `opened = useItem(target.id)` first. When `opened` exists and is not an event copy, it is the item (a routine copy, generated or stored, comes back from `useItem`, memoized per `items` and `rules`, so it is a stable object). Only when `opened` is an event copy or missing does the host fall back to `useItem(eventSeriesId(target.id))` and the retarget rule of spec 0010. `kept`, the item held through the exit animation, follows whichever item was resolved. Runner up: a type tag in the id (changes every stored id format).
- **The routine popup's header icon becomes its checkbox.** Figma draws the `repeat` icon there, but the repeat already shows in the control right under it, and the checkbox gives keyboard users their way to check a routine off. Runner up: `Mark done` in the `⋯` menu (two steps for the most common action).
- **The task popup has no header,** as Figma draws it: just the checkbox and the text. Deleting a task is clearing its text (the MVP rule, and the Stint task rule of spec 0011). A task's project and reminder wait for the projects feature (19). Runner up: a full header with heart, `⋯` and close (not in Figma, and three more Tab stops before a one line edit).
- **Routine edits apply from this copy on, by splitting the rule.** The MVP rule is that an edit applies to that copy and all later ones, and a repeat change restarts from that day. `splitRoutineRule` ends the old rule the day before and starts the rest from the opened copy's date. The later part keeps the rule's id and the earlier part takes the new id `<ruleId>~<startDate>` (deterministic, so the function stays pure and testable; unique, because a rule's `startDate` only ever moves later), so the opened copy's id (`<ruleId>:<ruleDate>`) never changes and the popup stays on it; earlier stored copies are re-pointed to the new id. When the opened copy is the rule's first, the rule changes in place, which is why typing more letters never splits again. Runner up: edits change the whole rule (simple, but rewrites past days, against the MVP).
- **A text or reminder edit keeps the routine's days.** A monthly rule's day comes from its start date, and a split moves the start date to the opened copy, which may be a clamped day (the 30th for a 31st routine). So `RoutineRule` gains `anchorDate: DateKey | null`: the date that sets the weekday or day of the month, `null` meaning `startDate`. A split that keeps the repeat copies `rule.anchorDate ?? rule.startDate` into the later rule; a repeat change sets it to `null` (a restart, the MVP rule). `isRoutineScheduled` and `routineCopies` read `anchorDate ?? startDate`. Runner up: accept the shift (a monthly routine would silently change its day after a typo fix).
- **A reminder can also be a flag on a routine or process.** Figma draws a bell chip on routines and processes, and a Figma note seen during spec 0002 says a reminder inherits its item's time. So `remind: boolean` goes on `RoutineRule`, `RoutineItem` and `ProcessItem`, toggled by `Remind me` in their `⋯` menu, ringing at the item's own `startMin` (feature 31 makes it ring). A standalone `reminder` item stays the way to say something at a time. Runner up: an attached reminder item with its own message and time (a new relation and a second popup for a chip).
- **The reminder header shows the word `Reminder`, not the message.** The message is optional and lives in its own field below, as Figma draws it. Runner up: the message as the header title (an empty title on every new reminder).
- **Processes edit progress, text and reminder only.** Pausing, resuming and moving a process (MVP) change which days it shows on, which is feature 20's drag work. `pauses` stays read only. Runner up: `Pause` and `Resume` in the `⋯` menu now (a process that vanishes from the day you are looking at, with no drag to bring it back).
- **`doneOn` is the later of today and the start day.** The MVP keeps one progress value with no history, and a finished process stays on the day it was finished; a process set to 100% on a future start day finishes there. Runner up: the date of the row you opened (a past row would back date the finish and hide the days in between).
- **The progress control is a Radix `Slider`** (from the `radix-ui` package already installed, styled in `src/ui/Slider.tsx` like Figma's 4 px bar), with a 12 px thumb that shows on hover and keyboard focus so the focus glow has a home. Runner up: the existing `ProgressBar` plus number input (not draggable).
- **Reminders and notes get popups here, and Reminder joins the create menu.** The create menu already makes notes with no way to edit them, and a Reminder item nobody can make is useless. Figma's create menu shows four rows; the fifth (`R`) follows the same look. Routines and processes are still made only in fixtures; making them from a task (the MVP's `Make a routine` and `Make a process`) comes with feature 20. Runner up: no Reminder row (reminders exist only in fixtures until the Plan panel).
- **No heart on the task, routine, process and reminder popups,** as Figma draws them; their project stays as it is (fixtures, or none for a new item) until the projects feature (19). The note popup keeps the heart, like the event popup it is built from. Runner up: a heart everywhere (not in Figma).
- **Chips hide under 112 px by a container query**, not by measuring in JavaScript, so a minute tick or resize never re renders a row. 112 holds the 18 icon slot, about five characters and a `D` chip. Runner up: always show chips (a deep overlap row shows only chips and no name).
- **Text limits**: 200 characters for task, routine, process, reminder and note text (the Stint name keeps 80, spec 0011); saved as typed, never trimmed while typing. Runner up: no limit (unbounded rows for feature 27 to deal with).
- **One producer for row facts.** `rowFacts(item)` in `src/lib/calendar-item.ts` returns the checkbox state, chips and time label; `itemAccessibleName` reads the same facts, so the row and its name cannot disagree. Runner up: each grid builds chips itself (the week and month would drift).
- **Lookups widen once more.** `findPopupItem(id)` returns any day item but a goal: an event (or copy), a Stint, a task, a note, a routine copy (stored or generated, via `findRoutineCopy`), a process or a reminder. The popup host resolves a routine copy id through `useItem(id)` (which already resolves `<ruleId>:<ruleDate>`) and keeps `eventSeriesId` for events only, so a routine copy id is never mistaken for an event copy. Runner up: a separate lookup per type in `useItemPopup`.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (Figma, read exact values at build time):
- Rows: 20 tall, `rounded-4`, px 4; icon slot 14 at x 4, text at x 22 (`text-12 font-medium`); trailing chips are `MetaChip` (20 tall, 12 icons, px 4, gap 2) flush right with 2 to spare; the reminder time is `text-12 foreground-tertiary` flush right, 4 in. The grid checkbox is the `TaskCheckbox` placed over the icon slot (its 24 px target centered on the 14 icon).
- Task popup (`Frame 64`): 360 by 52; `PopupShell` p 6; one line 346 by 38, `rounded-8` on `muted`, checkbox at 11, text at 33.
- Routine popup (`overlay-routine`): 280 by 92; header 36 (checkbox 18 at 10, title from 36, `⋯` 38 and close 38 with gap 4); `SegmentedControl` 266 by 36, three equal segments.
- Process popup (`overlay-process`): 280 by 97; header 36 (icon 18 at 10, title from 36, `⋯`, close); progress row 41 tall: the bar from 4 to 220, 4 tall, `foreground` fill on `muted`, `rounded-4`; the value right aligned 40 wide.
- Reminder popup (`Reminder`): 280 by 162; header 36 (bell 18 at 10, `Reminder` from 36, `⋯`, close); message box 266 by 64 (`rounded-8`, outline); time row 266 by 36 (`clock` 16 at 11, time at 35).
- Note popup: as the event popup (spec 0010) without its link row and time row.

**Data model sketch** (two new fields; everything else exists in spec 0004's model):

| Entity | Fields used here | Notes |
|---|---|---|
| `TaskItem` on a day | `text`, `done`, `startMin`, `projectId` | written: `text`, `done`; removed when edited to blank (AC-9) |
| `RoutineRule` | `id`, `text`, `repeat`, `startDate`, `endDate`, `skip`, `startMin`, `projectId`, **`remind: boolean` (new)**, **`anchorDate: DateKey \| null` (new, `null` means `startDate`; on or before `startDate`)** | written by split, stop repeating and remove this day; 1:N routine copies through `ruleId` |
| `RoutineItem` (copy) | `id` `<ruleId>:<ruleDate>`, `ruleId`, `ruleDate`, `done`, `text`, `repeat`, **`remind: boolean` (new)** | generated from the rule, or stored once checked or edited; a stored copy always matches its rule's `text`, `repeat`, `remind` |
| `ProcessItem` | `text`, `progress`, `doneOn`, `placement.date` (start), `pauses` (read only), **`remind: boolean` (new)** | written: `text`, `progress`, `doneOn`, `remind`; deleted from every day |
| `ReminderItem` | `text` (the message, may be `''`), `startMin`, `projectId` | written: `text`, `startMin`; created by the create menu; deleted |
| `NoteItem` on a day | `title`, `body`, `projectId` | written: `title`, `body`, `projectId`; deleted |

Fixtures: every rule, copy and process gets `remind: false` and every rule `anchorDate: null`, except `rule-weekly-review` and `proc-learn`, which get `remind: true` (for the bell stories). The existing stored `rule-stretch` copy gets its rule's `remind`; the build confirms it already matches its rule's text and repeat. Add one named scenario, `compactItems` in `fixtures/scenarios.ts` (existing scenarios and their story counts stay as they are): the default fixture plus, in the week of `now`, a done task, a monthly routine started on a 31st (`rule-bills`), a process at 100% finished yesterday, a blank reminder, and a note with a project. `checkFixture` gains: a stored routine copy matches its rule's `text`, `repeat` and `remind`; a rule's `anchorDate`, when set, is on or before its `startDate`; a process's `doneOn`, when set, is not before its start day. Its `order` uniqueness rule leaves routine copies out (they all carry `ROUTINE_COPY_ORDER` and sort by `ruleId`), so two routines checked on one day are valid. No migration (Phase 1 stores nothing; feature 27 maps `remind` and `anchorDate`).

**State transitions**:
- Task: open ⇄ done (checkbox on the grid or in its popup); exists → removed (edited to blank, popup closes).
- Routine copy: generated → stored (first check, or a split that touches it) → stored with new `done`; scheduled → skipped (`Remove this day`) or past the end (`Stop repeating`).
- Routine rule: one rule → two rules (an edit from a copy after its start: the earlier part under a new id, ending the day before; the later part keeping the id, starting on the copy's date).
- Process: open (`doneOn: null`) → done (progress 100, `doneOn` set) → open (below 100); exists → deleted.
- Reminder, note: exists → deleted.
- Popup: the event popup's states (spec 0010), now opened for all seven day item types.

**Interface surface** (no network API; the components, hooks, actions and pure functions this adds or changes):

| Name | Kind | Inputs | Output | Where used | Notes |
|---|---|---|---|---|---|
| `rowFacts` | pure (`src/lib/calendar-item.ts`) | `item: Item` | `{ check: 'open' \| 'done' \| undefined, done: boolean, chips: readonly RowChip[], timeLabel: string \| undefined, spoken: readonly string[] }` | `DayColumn`, month `ItemRow`, `itemAccessibleName` | `RowChip = { kind: 'repeat', letter: 'D' \| 'W' \| 'M' } \| { kind: 'percent', label: string } \| { kind: 'bell' }`; `check` only for task and routine; `done` strikes the text (task or routine done, process at 100) |
| `calendarItemView` | pure (changed) | | | grids | process icon `process-done` at 100 (as today); reminder title `Reminder` when blank (`isUntitled` true) |
| `itemAccessibleName` | pure (changed) | | `string` | grids | adds `reminder on` after the repeat or percentage (AC-7); a blank reminder leaves the title part out |
| `CalendarRow` | component (changed, `src/ui/calendar-item/`) | adds `checkbox?: ReactNode`, `trailing?: ReactNode`, `done?: boolean` | | grids | with `checkbox`, renders a `relative` wrapper holding the button (icon slot left empty, `aria-hidden`) and the checkbox over the slot; every other prop still goes to the button; `trailing` sits inside the button, `aria-hidden`, in an `@container` that hides it under 112 px; `done` adds `line-through text-foreground-tertiary` |
| `Slider` | component (new, `src/ui/Slider.tsx`) | `value`, `onValueChange`, `aria-label`, `aria-valuetext`, `step`, `min`, `max` | | process popup | Radix Slider; 4 px bar; thumb on hover and focus |
| `MenuCheckboxItem` | component (new, in `src/ui/Menu.tsx`) | Radix `CheckboxItem` props plus `icon` | | routine and process `⋯` | checked mark like `MenuRadioItem` |
| `updateTask` | store action (exists, spec 0011) | `id`, `patch` | `void` | grid checkbox, task popup | unchanged; serves both the check and the text |
| `findRoutineCopy` | pure (exists, `src/data/routines.ts`) | `rules`, `items`, `id` | `RoutineItem \| undefined` | actions | unchanged |
| `storeRoutineCopy` | pure (new, `routines.ts`) | `items`, `copy: RoutineItem`, `patch: { done }` | `readonly Item[]` | `setRoutineDone` | replaces the stored copy, or appends the generated one with the patch |
| `setRoutineDone` | store action (new) | `copyId`, `done` | `void` | grid checkbox, routine popup | unknown or unscheduled id does nothing |
| `splitRoutineRule` | pure (new, `routines.ts`) | `rules`, `items`, `copy: RoutineItem`, `patch: RoutinePatch` | `{ rules, items }` | `updateRoutine` | `RoutinePatch = Partial<Pick<RoutineRule, 'text' \| 'repeat' \| 'remind'>>`. If `copy.ruleDate` is the rule's `startDate`: patch the rule in place (a repeat change also sets `anchorDate: null`). Else, with `earlierId = <ruleId>~<rule.startDate>`: earlier rule `{ ...rule, id: earlierId, endDate: day before, skip: skips before }`, later rule `{ ...rule, ...patch, startDate: copy.ruleDate, skip: skips on or after, anchorDate: repeat changed ? null : rule.anchorDate ?? rule.startDate }`; stored copies before the date get `ruleId: earlierId` and id `<earlierId>:<ruleDate>`; stored copies on or after get the patch, and those the later rule no longer schedules are dropped. Same arrays when the patch changes nothing |
| `isRoutineScheduled`, `routineCopies` | pure (changed, `routines.ts`) | | | selectors | the repeat day is judged from `anchorDate ?? startDate`; `startDate` stays the first allowed date |
| `updateRoutine` | store action (new) | `copyId`, `patch` | `void` | routine popup | resolves the copy with `findRoutineCopy`, applies `splitRoutineRule`; nothing for an unknown id |
| `PopupShell` | component (changed, `src/ui/`) | adds `ignoreOutside?: string` | | item popup host | a selector whose matches are neither a press outside nor a focus outside |
| `stopRoutineAfter` | pure + action (new) | copy | | routine `⋯` | rule `endDate` = `copy.ruleDate`; stored copies after it dropped |
| `removeRoutineDay` | pure + action (new) | copy | | routine `⋯` | rule `skip` gains `copy.ruleDate`; the stored copy for that date dropped |
| `applyProcessPatch` | pure (new, `src/data/processes.ts`) | `process`, `patch: ProcessPatch`, `today` | `ProcessItem` | `updateProcess` | `ProcessPatch = Partial<Pick<ProcessItem, 'text' \| 'progress' \| 'remind'>>`; progress clamped to 0 to 100 and rounded; `doneOn` = `max(today, start)` when it becomes 100 and stays as it was while it stays 100; `null` below 100; same object when nothing changes |
| `updateProcess` | store action (new) | `id`, `patch` | `void` | process popup | `today` from the session store |
| `applyReminderPatch`, `updateReminder` | pure + action (new, `src/data/reminders.ts`) | `id`, `patch: Partial<Pick<ReminderItem, 'text' \| 'startMin'>>` | | reminder popup | text as typed; `startMin` in 0 to 1439 |
| `applyNotePatch`, `updateNote` | pure + action (new, `src/data/notes.ts`) | `id`, `patch: Partial<Pick<NoteItem, 'title' \| 'body' \| 'projectId'>>` | | note popup | textless body saves `richText('')` |
| `buildNewItem`, `CreatableType` | pure (changed, `create.ts`) | adds `'reminder'` | | create menu | `{ type: 'reminder', text: '', startMin: minute, projectId: null }` |
| `deleteItem` | store action (unchanged) | `id` | | task, process, reminder, note popups | routines never go through it (they use `removeRoutineDay`) |
| `findPopupItem` | read (changed) | `id` | any day `Item` but a goal, or `undefined` | `useItemPopup` | see Calls |
| `ItemPopup` | component (changed) | | | `App` | cases `task`, `routine`, `process`, `reminder`, `note`; `goal` still `null`; routine ids resolved with `useItem(id)` |
| `TaskPopup`, `RoutinePopup`, `ProcessPopup`, `ReminderPopup`, `NotePopup` | components (new, `src/features/item-popup/<type>/`) | the item, `open`, `getAnchor`, `focusTitle`, `onClose`, `onPressOutside`, `returnFocus` | | `ItemPopup` | AC-9 to AC-16; `TaskPopup` keeps a dirty flag and removes a task edited to blank on unmount, guarded as spec 0011's task lines |
| `createMenuEntries` | pure (changed, `entries.ts`) | | | create menu | adds `{ type: 'reminder', label: 'create Reminder', binding: 'createMenu.reminder' }`; the binding `R` in scope `create-menu` |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| draw a row | checkbox state | `item.done` (task, routine copy) through `rowFacts` |
| draw a row | repeat letter | `item.repeat` (the copy's, equal to its rule's): `daily` `D`, `weekly` `W`, `monthly` `M` |
| draw a row | percentage | `item.progress` as `${progress}%` |
| draw a row | bell chip | `item.remind` (routine copy, process) |
| draw a row | reminder time | `formatMinutes(item.startMin)` |
| draw a row | struck through | task or routine `done`, process `progress === 100` |
| draw a row | whether chips show | row width, a CSS container query at 112 px |
| check on the grid | which copy, new `done` | the row's `data-item` id; `!item.done` |
| check a generated routine copy | the stored copy | `findRoutineCopy(rules, items, id)` with `done` set; id, order (1000), text, repeat, remind, project, time from the rule |
| open | which item and type | `onOpenItem`'s id, `findPopupItem(id)`; the opened date from the clicked row (a process on several days) |
| task popup | text, done | `task.text`, `task.done` |
| task popup | removal on close | the dirty flag and `text.trim() === ''` at unmount |
| routine popup | repeat selected | `copy.repeat` |
| routine edit | the split date | `copy.ruleDate` |
| routine edit | earlier rule's id | `<ruleId>~<rule.startDate>` |
| routine edit | later rule's anchor | `rule.anchorDate ?? rule.startDate`; `null` when the repeat changed |
| routine edit | earlier rule's end | the day before `copy.ruleDate` (`addDays`, `date-fns`) |
| stop repeating | new end, disabled state | `copy.ruleDate`; disabled when `rule.endDate === copy.ruleDate` |
| remove this day | skip date | `copy.ruleDate` |
| process popup | slider value, label | `process.progress`, `${progress}%` |
| process at 100 | `doneOn` | the session store's `today` and `process.placement.date`, the later one |
| reminder popup | message, time options | `reminder.text`; `timeOptions` from spec 0010's 15 minute list plus `reminder.startMin` |
| reminder popup | dialog name | `reminder.text`, else `formatMinutes(reminder.startMin)` |
| note popup | title, body, heart | `note.title`, `note.body`, `note.projectId` |
| create Reminder | date, time, id, order | the create request (spec 0009): clicked date and minute; `crypto.randomUUID()`; `nextOrderOn(items, date)` |
| delete (task, process, reminder, note) | which item | the popup's item id; focus to the opened date's column or card (spec 0010) |

**Key invariants**:
- A stored routine copy is scheduled by its rule (spec 0004) and matches its rule's `text`, `repeat` and `remind`.
- A routine edit never changes a copy dated before the opened copy, and never changes the opened copy's id.
- A process's `doneOn` is set exactly when `progress` is 100 and is never before its start day.
- Checking a task or routine on the grid never selects the row, opens or closes a popup, or creates an item.
- Chips and names come from `rowFacts` only; `src/ui` parts take display props, never an `Item`.
- Edits never mutate: arrays are new, only changed objects are new; nothing reaches any storage.
- Screens import hooks and actions from `@/data`, never a store (`src/data/AGENTS.md`).

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. All text renders as text; note bodies go through TipTap's schema (spec 0010), never raw HTML.

**Configuration required**: none.

**Critical test scenarios** (each maps to an acceptance criterion):
- Grid check off: click a task's checkbox, it shows `square-check` and strikes through, no popup opens and the create menu does not open; click a generated routine copy's checkbox, only that day's copy is checked and stored, verifies **AC-1**, **AC-2**, **AC-19**
- Chips: a daily, weekly and monthly routine show `D`, `W`, `M`; a process shows `12%` and at 100 `circle-check`, struck text and `100%`; a reminded routine shows the bell after its repeat chip; a narrow row hides chips, verifies **AC-2** to **AC-6**
- Names: each row's name reads as AC-7 and changes when checked, verifies **AC-7**
- Task popup: click a task, the 360 popup opens beside it with the text focused; type, the row updates; press `Enter`, it closes and focus returns to the row; clear the text and press `Escape`, the task is gone; open and close untouched in `StrictMode`, nothing is removed, verifies **AC-8**, **AC-9**
- Routine split: on a weekly routine started three weeks ago, open this week's copy, type a letter: last week's copy keeps the old text, next week's shows the new one, and the popup stays open; switch to `Daily`: copies appear every day from this copy's date on, none before; `Remove this day` closes the popup and that day stays empty, verifies **AC-10** to **AC-12**, **AC-19**
- Routine first copy: editing the rule's first copy changes the rule in place (one rule, same id); typing five letters from a later copy leaves exactly two rules, also under a `StrictMode` double mount, verifies **AC-11**
- Monthly clamp: on `rule-bills` (the 31st), a text edit from its 30 November copy keeps December's copy on the 31st; a repeat change to monthly from the same copy restarts on the 30th each month, verifies **AC-11**
- Grid checkbox with a popup open: with a note popup open, click a task's checkbox: the task is checked, the note popup stays open, focus stays in it, verifies **AC-1**
- Process: drag the slider to 100, the row shows `circle-check` and `100%` and `doneOn` is today; press `ArrowLeft`, it reopens and `doneOn` is cleared; set 100 on a process starting next week, `doneOn` is its start day; `Delete process` removes it from every day, verifies **AC-13**, **AC-14**
- Reminder: create one from an empty slot with `R`, the popup opens with the message focused; leave it blank, the row reads `Reminder` and its time; pick `15:00`, the row moves, verifies **AC-15**, **AC-17**
- Note: open a note, rename it, write a body, pick a project: the grid note shows all three; `Delete note` removes it, verifies **AC-16**
- Keyboard: `Tab` order per popup as AC-18; `Space` on the routine popup's checkbox checks the copy; `W` with focus in a popup does nothing, verifies **AC-18**
- Purity (unit): `rowFacts` per type, `splitRoutineRule` (first copy in place, later copy split, repeat change dropping unscheduled copies, skips split by date, frozen inputs), `stopRoutineAfter`, `removeRoutineDay`, `storeRoutineCopy`, `applyProcessPatch` (`doneOn` rules, clamp), `applyReminderPatch`, `applyNotePatch`, `checkFixture` catching a stale stored copy, verifies **AC-11**, **AC-14**, **AC-19**
- Auth/permission: not applicable (no accounts in Phase 1).

**Files** (target layout):

| File | Role |
|---|---|
| `src/data/types.ts`, `fixtures/build-fixtures.ts`, `fixtures/day-content.ts`, `fixtures/check-fixture.ts`, `fixtures/scenarios.ts` | `remind`, fixture values, the two new rules, `compactItems` |
| `src/data/routines.ts` (+ test), `processes.ts` (+ test), `reminders.ts` (+ test), `notes.ts` (+ test), `create.ts` (+ test) | the pure helpers above |
| `src/data/actions.ts`, `index.ts` | `setRoutineDone`, `updateRoutine`, `stopRoutineAfter`, `removeRoutineDay`, `updateProcess`, `updateReminder`, `updateNote`, the widened `findPopupItem` |
| `src/lib/calendar-item.ts` (+ test) | `rowFacts`, the name changes |
| `src/ui/calendar-item/CalendarItem.tsx` (+ stories), `src/ui/Slider.tsx` (+ stories), `src/ui/Menu.tsx` (+ stories) | row slots, slider, checkbox menu item |
| `src/features/week-grid/DayColumn.tsx`, `src/features/month-view/ItemRow.tsx` (+ stories) | checkbox, chips and time on rows |
| `src/features/item-popup/{task,routine,process,reminder,note}/` (+ stories), `ItemPopup.tsx` | the five bodies and the host cases |
| `src/features/create-menu/entries.ts`, `src/app/shortcuts/bindings.ts` | `create Reminder` and `R` (free in the `create-menu` scope, which holds `S`, `T`, `N`, `E`) |
| `src/ui/PopupShell.tsx` | `ignoreOutside` |
| `src/app/useItemPopup.ts`, a new `src/app/CompactItemsFlow.stories.tsx` | the lookup and the flow stories |
| `design.md`, `src/features/item-popup/AGENTS.md` (by `/sync`) | a short note on row chips and the five popups |

## Build plan

Ordered for the Facade approach: the in memory data and pure helpers first, because the rows and every popup read them; then the rows on both grids (visible on fixtures at once); then the popups in stories; and last the wiring, create menu and full flows.

1. **Data: the new fields and the writes.** `remind` and `anchorDate` on the types and fixtures (with `isRoutineScheduled` and `routineCopies` reading the anchor), the `compactItems` scenario and the new `checkFixture` rules (routine copies left out of the order rule); `storeRoutineCopy` and `setRoutineDone`; `splitRoutineRule`, `updateRoutine`, `stopRoutineAfter`, `removeRoutineDay`; `applyProcessPatch` and `updateProcess`; `applyReminderPatch` and `updateReminder`; `applyNotePatch` and `updateNote`; `reminder` in `buildNewItem`; the widened `findPopupItem`; unit tests for each, frozen inputs included. Satisfies **AC-2**, **AC-11**, **AC-12**, **AC-14**, **AC-19**
2. **Rows on both grids.** `rowFacts` and the name changes; `CalendarRow` gains `checkbox`, `trailing` and `done` with the 112 px container query; `DayColumn` and month `ItemRow` place the checkbox (wired to `updateTask` and `setRoutineDone` through `@/data`, never selecting or opening), the chips and the reminder time; row stories in week and month with a11y checks. Satisfies **AC-1** to **AC-7**, **AC-20**
3. **The five popup bodies.** `Slider` and `MenuCheckboxItem` in `src/ui`; `TaskPopup` (hidden header, line, `Enter` closes, removal when edited to blank), `RoutinePopup` (checkbox, title, segmented repeat, `⋯` with remind, stop, remove), `ProcessPopup` (title, slider, `⋯` with remind and delete), `ReminderPopup` (message, `TimeSelect`, delete), `NotePopup` (title, heart, `RichTextField`, delete); stories on fixtures for every popup state in AC-20. Satisfies **AC-9** to **AC-16**, **AC-18**, **AC-20**
4. **Wire it and prove the flows.** The five cases in `ItemPopup` with the opened item resolved first by `useItem` (event copies still fall back to `eventSeriesId`); `ignoreOutside` on `PopupShell` and the `[data-row-check]` skip in `useItemPopup`, so a grid check never closes a popup; `findPopupItem` in `useItemPopup`; `create Reminder` and `R` in the create menu; flow stories with play functions for grid check off, each popup, the routine split, deletes and create Reminder; the `design.md` note. Satisfies **AC-8**, **AC-17**, **AC-18**, **AC-20**

## Consequences

**Positive**:
- Every item type on the grid now opens a popup, so the Phase 1 shell has no dead clicks left on the calendar.
- Checking things off on the grid is one click, the most common action in the product.
- Routine edits keep history the MVP way, and the split is one pure, tested function that feature 28 can keep as is.
- The bell flag gives feature 31 a clear list of what rings and when, with no new relation to sync.

**Negative / tradeoffs**:
- The grid checkbox is pointer only; keyboard users take two steps (open, then check) to check off.
- The routine popup puts a checkbox where Figma draws the repeat icon, and the create menu gains a row Figma does not draw; a reviewer comparing to Figma will see both (recorded on purpose).
- A routine edit from a later copy creates a second rule each time it starts from a new date, so a routine edited often becomes several rules (invisible to you, but feature 27 must map them).
- Changing the repeat from a copy on a clamped day (the 30th of a 31st routine) restarts the routine on that day of the month, as the MVP's restart rule does; text and reminder edits keep the day through `anchorDate`, one more field for feature 27 to map.
- Split earlier rules get ids like `rule-x~2026-11-02`, and since rows on a day break order ties by rule id, a split can reorder two routines' earlier copies on the same day.
- Tasks, routines, processes and reminders cannot change project in this feature, and processes cannot be paused or moved (features 19 and 20).
- `CalendarRow`, `itemAccessibleName` and the item popup host change again, so their tests and stories from specs 0006, 0007 and 0011 change with them.

**Neutral**:
- Two new fields: `remind` on three types and `anchorDate` on routine rules; feature 27 maps them.
- `deleteItem` is unchanged; routines use their own two actions.
- No new icon is synced: `repeat`, `loader`, `circle-check`, `bell-2`, `text-edit`, `arrows-repeat`, `trash-can` and `clock` are already in `src/ui/icons/`.

## Follow-up

- [ ] Feature 19: project picking for tasks, routines, processes and reminders (a heart, or `#` as in the MVP).
- [ ] Feature 20: pausing, resuming and moving a process; making a routine or a process from a task; dropping a task onto a Stint.
- [ ] Feature 31: ring at a reminder's time and at a reminded routine's or process's `startMin`; decide whether a process reminds every day it carries over.
- [ ] Removing a new item left blank (task, note, reminder, event) when its popup closes untouched, for every type at once.
- [ ] Ask the designer to confirm the routine popup's checkbox in place of the repeat icon, the fifth create menu row, and a note popup frame.
- [ ] Routines lack custom repeat cases (every two weeks, weekdays), from the Figma note in spec 0002; a later routine spec.
- [ ] A keyboard way to check off a row on the grid without opening it, if two steps prove slow (joins the deferred keyboard create menu item).
- [ ] Undo or confirm for `Delete process`, `Delete reminder`, `Delete note` and `Remove this day` (joins the existing delete follow up).
