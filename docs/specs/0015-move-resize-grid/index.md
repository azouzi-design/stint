# 0015. Move and resize items on the grid, with a copy, cut, paste and clear menu

**Date**: 2026-12-17
**Status**: In Progress

## Summary

You can drag any item on the week grid to another day or time, stretch an event or a finished Stint from its bottom edge, and drag a row between day cards in the month view. Every move snaps to 15 minutes. A right click menu (and the same keys on a focused item) offers Copy, Cut, Paste and Clear, so you can move an item to a week or month you cannot see. The move rules live in pure functions in `src/data`; the drag and the resize share one small pointer controller of our own, so a pointer move redraws only the dragged item and never the rest of the grid.

## Requirements

**User stories**:
- As someone planning a week, I want to drag an item to another time or day, so that my plan follows what really changed without retyping anything.
- As someone running Stints, I want to stretch an event or a past Stint from its bottom edge, so that its length matches what happened.
- As someone planning ahead, I want to cut an item and paste it into another week or month, so that I can move it somewhere I cannot see right now.
- As a keyboard user, I want keys that move, copy, cut, paste and clear the focused item, so that none of this needs a mouse.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

*Week view: move*
- **AC-1**: Pressing a movable item in the week grid and moving the pointer at least 4 px starts a drag; a press released before that opens the item popup exactly as today. While dragging, the item stays in place at half opacity, and a preview of it (its own look, with the `shadow-overlay` lift) sits at the drop slot in the day column under the pointer, showing its new time: `formatMinutes(start)` for a row, `` `${formatMinutes(start)} – ${formatMinutes(end)}` `` for a block. Releasing over a day column moves the item to that day and slot; it is then selected and focused at its new place, and the click that ends the drag opens no popup and no create menu. A right click on an item selects and focuses it (no popup opens) before the context menu shows.
- **AC-2**: The drop time follows the pointer in 15 minute steps. The vertical travel is the pointer's distance from the top of its column now minus at the press (so scrolling during the drag counts), converted to minutes (88 px per hour, design px) and rounded to the nearest 15; when that is 0 the start is unchanged, otherwise the new start is the old start plus the travel, rounded to the nearest multiple of 15. A block keeps its length and stays inside its day (start at least 00:00, end at most 24:00); a row's start stays within 00:00 to 23:45. A purely sideways drag changes only the day. A move to another day gives a task, note or reminder `nextOrderOn` the target day; a time only move keeps its `order`.
- **AC-3**: Escape during a drag, or releasing outside every day column, puts the item back unchanged. An open item popup or create menu closes when a drag starts. The checkbox on a row never starts a drag. The grid scrolls up or down while the pointer is near its top or bottom edge; a drag never changes the shown week.
- **AC-4**: Events, finished Stints, tasks, notes, reminders, routine copies and processes can move. A running or paused Stint cannot be dragged or resized: a press on it opens its popup as today.
- **AC-5**: Moving a routine copy (time or day) stores that copy at its new place with the same `ruleId` and `ruleDate`; the rule never generates a second copy for that `ruleDate`, and every other copy is unchanged.
- **AC-6**: Moving or resizing a copy of a repeating event writes to the series, as the event popup does: the series takes the new start and end times, and a day move shifts the series' date by the same number of days (a weekly event moves weekday, a monthly one moves day of month, a daily one starts that many days later). Every copy follows. A one off event just moves.
- **AC-7**: Moving a process changes its time on every day it shows. A day change follows these rules, and a refused one snaps back: dropped on the day it was dragged from, only the time changes; a process at 100% or a target before today is refused; a process that has not started (start after today) takes the target as its new start day; a started one dropped on today resumes (no pause covers today or later); dropped on a later day it is paused from tomorrow until that day, and it shows on that day as its return day. The same rules apply to keyboard moves (AC-15).

*Week view: resize*
- **AC-8**: Events and finished Stints show a resize zone along their bottom edge (6 px tall, `ns-resize` cursor, a short bar shown on hover). Dragging it changes the end in 15 minute steps: the end is the multiple of 15 nearest the pointer, at least the first multiple of 15 that is 15 or more minutes after the start (10:07 gives 10:30), at most 24:00; when those two limits cross (a start after 23:45) the end is 24:00. The block grows or shrinks live and shows its new range; releasing saves, Escape restores. When a finished Stint's new length is below its focused time, the focused time drops to the new length.

*Month view*
- **AC-9**: An item row in a month day card drags to another card, greyed cards included; the card under the pointer shows the focus ring outline while it is the target. The drop keeps the item's time and changes its day, with the same per type rules as AC-4 to AC-7. Dropping on its own card, outside every card, or pressing Escape changes nothing. Rows inside the day popover and `+N items` do not drag.

*Copy, cut, paste, clear*
- **AC-10**: A right click on an item (a week block or row, a month row, a row in the month day popover) opens a context menu with Copy, Cut, Paste and Clear, each with its key chip (`⌘C`, `⌘X`, `⌘V`, `⌫`; `Ctrl` on Windows). A right click on empty space (a week column, a month card) opens it with Paste only. The menu also opens by keyboard: the context menu key fires the browser's own `contextmenu` event, and `Shift+F10` (bound by us, since Mac browsers fire nothing) dispatches a synthetic `contextmenu` event at the focused item's or day's bottom left corner, which Radix opens on. Paste is disabled when the clipboard is empty (no paste is ever refused otherwise); a running or paused Stint offers only Copy; a process offers no Cut. The menu is our own (Radix Context Menu in the `Menu` look); the browser menu never shows on the grid.
- **AC-11**: Copy holds a snapshot of the item in the app's own clipboard (in memory, not the system clipboard); the item stays. Pasting a copy adds a new item with a new id at the target, with the same type and fields except: a task pastes not done; a routine copy pastes as a plain open task; a repeating event copy pastes as a one off event; a Stint (finished, running or paused) pastes as a finished planned Stint with 0 focused minutes, the same title (a null title stays null), project and notes, and its tasks copied as new open tasks; its length is `endMin − startMin` for a finished Stint, and for a live one the time from its start to `liveEndMin` at the moment of the copy, rounded up to 15, at least 15; a process pastes at 0% starting on the target day, with no pauses and `rank` null. A pasted item gets `nextOrderOn` its day.
- **AC-12**: Cut removes the item at once (a Stint with its tasks; a routine copy only that day; a repeating event copy the whole series) and holds it. The first paste puts it back as a move: same id, at the target (a routine copy keeps `ruleId` and `ruleDate`, a series shifts as in AC-6, a Stint brings its tasks back). After that paste the clipboard holds it as a copy, so further pastes make copies. A cut never pasted is simply gone (no undo in Phase 1). If a cut routine copy's rule no longer exists or no longer covers its `ruleDate` (stopped, split or removed meanwhile), it pastes as a plain open task instead, so it can never land invisible.
- **AC-13**: The paste target is: on the week grid by pointer, the right clicked day at the minute under the pointer rounded down to 15 (the create menu's rule), on an item or on empty space alike; on a month card by pointer, that card's day at the item's own time; by keyboard, the focused item's day (or the focused day in month view) at the pasted item's own time (the time it had when copied or cut), never the focused item's time. A block is moved earlier if needed so it ends by 24:00. The pasted item is then selected, focused and scrolled into view.
- **AC-14**: Clear does what the popup's delete does: the item is removed (a Stint with its tasks); a routine copy removes that day only (`removeRoutineDay`); a repeating event copy deletes the series; a process is deleted from every day. Clear is not offered on a running or paused Stint.

*Keyboard*
- **AC-15**: With an item focused in the week grid: `⌘C`, `⌘X`, `⌘V` and `Backspace` or `Delete` copy, cut, paste and clear; `Shift+ArrowUp` and `Shift+ArrowDown` move it 15 minutes earlier or later; `Shift+ArrowLeft` and `Shift+ArrowRight` move it one day within the shown week (nothing at the week's edge); `Mod+Shift+ArrowUp` and `Mod+Shift+ArrowDown` shorten or lengthen a block by 15 minutes. `Alt` with an arrow stays the browser's (spec 0006, its story stays green), and plain arrows keep moving focus. All follow the rules of AC-2 and AC-4 to AC-8, and focus stays on the moved item. In month view, the clipboard keys work on a focused day (paste) and on a focused row in the day popover (if that popover pushes its own shortcut scope, the bindings are registered there too). None of these keys act while typing in a field. The clipboard keys act only when focus is on a `[data-item]` or a day (`[data-column]`, `[data-day]`) inside the calendar; anywhere else (a checkbox, the side panel, page text) they decline and the browser's own behavior runs.
- **AC-16**: After a move, resize, cut, paste or clear, a polite live region announces it in words: `Moved to Thursday 17 December, 10:15` (week, or a keyboard move), `Moved to Thursday 17 December` (month, where the time stays), `Moved the whole series to Thursday 17 December, 10:15` (a repeating event), `Ends at 11:30`, `Cut`, `Pasted on Friday 18 December, 09:00`, `Cleared`. A refusal says why: `process-done` `A finished process cannot change day`, `process-past` `A process cannot move to a past day`, `live-stint` `A running Stint stays where it is`, `not-resizable` `Only events and finished Stints can change length`, `not-found` `That item is gone`.

*Performance*
- **AC-17**: During a drag or a resize, a pointer move renders only the drag layer (the preview, or the resized block's overlay), never a `DayColumn`, a `DayCard` or another item, and crossing from one column or card to the next renders only the drag layer too; measured with React's `Profiler` in a browser test. A minute tick during a drag still renders only what spec 0006 AC-13 allows.

## Decision

**Chosen option**: Option 1: one pointer controller of our own (a pure state machine plus one delegated listener per grid) for moving on both views and for the resize, the move rules as pure functions in `src/data`, an in memory clipboard in the session store, and one shared context menu feature that wraps the calendar.

Moving, resizing and the clipboard all reduce to one pure rule per item type (`applyMove`, `applyResize`, `applyPaste`, `applyCut`, `applyClear` over `{ items, rules }`), and the screens only turn pointer and key input into a target day and minute.

**Implementation skills**: `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the Context Menu part in `src/ui/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`, keeping pointer moves off the columns) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`, the menu wrapping the calendar slot) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (each with the runner up; this ran unattended, so each takes the recommended pick):
- **Design source: `design.md` and the current grid look.** No Figma frame for drag, resize or the context menu is known; the preview reuses the item's own look with the `shadow-overlay` lift, the menu reuses `Menu` and `MenuItem` with `KeyChip`. Runner up: draw the states in Figma first (adds a design round for small visual states).
- **Snap to 15 minutes**, the same step as the create menu and the event popup lists. Runner up: 5 minutes (fussy at 88 px per hour, and out of step with the popup lists).
- **Our own pointer controller, not `@dnd-kit/core`, for grid moves.** Spec 0001 picked dnd-kit for moving and left the details to this feature. In dnd-kit 6 every `useDraggable` and `useDroppable` reads a context that changes each time the drop target changes, so every item and column (hundreds of rows in month view) would render on each column crossing, against AC-17; its default drop detection also follows the dragged rect, not the pointer, while the week drop is pure geometry (pointer y in a column). A delegated `pointerdown` on the grid, pointer capture, `elementFromPoint` to find the `[data-column]` or `[data-day]` under the pointer, and a small drag layer give exact geometry, share code with the resize, and render only the layer. dnd-kit stays installed for list reordering later (a Stint's tasks). Runner up: dnd-kit with `pointerWithin` and the hooks in thin memoized wrappers (still renders every wrapper on each target change, plus a scroll offset fix).
- **Drag starts after 4 px of travel**, so a click still opens the popup; the click that ends a drag is swallowed once (a capture listener), so neither the popup nor the create menu opens. Escape (a `keydown` listener while dragging) cancels. Runner up: a press and hold delay (slower for mouse users).
- **Auto scroll is ours too**: while dragging or resizing, a pointer within 40 design px of the scroll area's top or bottom scrolls it each animation frame, faster the closer it is, and the drop slot is worked out again from the pointer each frame, so it never drifts. Runner up: no auto scroll (a long move needs two drags).
- **Resize from the bottom edge only.** A 15 minute block is 22 px tall; two handles would crowd it, and moving the block already changes the start. Runner up: top and bottom handles.
- **Drop time keeps the item's minutes when the pointer has not travelled a step**, so a sideways drag never changes the time. Runner up: always snap the start to the grid (a 10:07 event dragged sideways would jump to 10:00).
- **Repeating event copies move the series**, the same rule the event popup already follows (writes go to the series, spec 0010). Runner up: build "this day only" now (`skip` plus a new one off event), which the scope backlog holds as its own decision.
- **Processes follow the MVP move rule** (paused from tomorrow, back on the target day), with one change to `isProcessShownOn`: a process also shows on a future day that ends one of its pauses, so the drop is visible at once. Runner up: allow only a time change for started processes (simpler, but the MVP lets you postpone one).
- **A finished Stint's focused time is lowered to fit a shorter length.** Focused time can never exceed the block it sits in. Runner up: refuse a resize below the focused time (a block you cannot shrink, with no hint why).
- **Running and paused Stints are fixed in place.** Their start is the real start and their end is live; changing them belongs with real timing (feature 30). Runner up: allow moving the start of a paused Stint.
- **The clipboard is in memory, in the session store**, not the system clipboard. Phase 1 persists nothing, an item snapshot is not text, and the system clipboard asks for permission in some browsers. Runner up: write JSON to the system clipboard (lets you paste across tabs, costs a permission prompt and a parser).
- **Cut removes at once and the first paste is a move** (keeps the id), as in the MVP. Runner up: cut only marks the item until pasted (two states to show, and the item would sit in a week you left).
- **A pasted task is open, a pasted process starts at 0%, a pasted Stint is planned.** A copy is a new piece of work, not a duplicate of finished history. Runner up: copy `done` and progress as they are.
- **Copy of a Stint copies its tasks as new open tasks.** "Plan the same session again" is the common reason to copy a Stint. Runner up: paste the Stint alone.
- **A process offers no Cut.** Cutting would remove it from every past day it showed on; dragging already moves it with the right history rule. Runner up: cut as a move with the AC-7 rule (a process that vanishes from history until pasted).
- **Greyed month cards accept drops.** They are real days on screen. Runner up: refuse them, as the MVP did for processes only.
- **Keyboard moves with `Shift` and the arrows, resize with `Mod+Shift`**, handled in the grid's own key handler (the grid owns the arrow keys, spec 0006). `Alt` with arrows stays the browser's (Back and Forward on Windows), as spec 0006 decided; `Alt+Shift` is the Windows layout switch; `Mod+Alt+Arrow` switches tabs in Chrome on Mac. This gives resize and move a single pointer free path (WCAG 2.5.7 and 2.1.1), which Stints otherwise lack (their popup times are read only, spec 0011). Runner up: a pick up, move, drop mode on `Space` (slower, and needs its own announcements).
- **One context menu for both views, wrapping the calendar slot** in a new `src/features/item-menu/`, reading its target from the event target (`data-item`, `data-column`, `data-day`) when it opens. One menu instance instead of one per item keeps item renders cheap. Runner up: a `ContextMenu` around every item (hundreds of Radix roots in month view).
- **Clipboard keys are app bindings** (`item.copy` `Mod+C`, `item.cut` `Mod+X`, `item.paste` `Mod+V`, `item.clear` `Backspace`, `item.delete` `Delete`) in the shortcut table, so the menu chips read from it. The registry gains a way for a handler to decline (`run: () => void | false`; on `false` the key is not prevented), so copying page text still works; the handlers decline unless focus is on a calendar item or day, and keep `whileTyping` off. `Shift+F10` joins them as `item.menu`. Runner up: a keydown listener inside each grid (chips and keys would drift apart).
- **No drag from the day popover, no touch drag, no drag across weeks, no drop onto a Stint, routine or process row.** Each is listed in Follow-up. Touch belongs with the phone day list (feature 21); cut and paste covers other weeks.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (from `design.md` and the current grid, no Figma frame):
- Drag preview: the item's own `CalendarBlock` or `CalendarRow` at the drop slot, full column width at indent level 0, `shadow-overlay`, above every item; its time label replaces the trailing area on a row and sits on the title line of a block (`text-12`, `foreground-secondary`). The original keeps its place at `opacity-50`.
- Month drag: a `CalendarRow` follows the pointer (fixed position in a portal, drawn by the drag layer), the target card gets the `shadow-focus` ring.
- Resize zone: the bottom 6 px of a block, `cursor-ns-resize`; on hover a 16 by 2 px rounded bar centred in it, `foreground-tertiary`. While resizing, the block shows the range label as the preview does.
- Context menu: the `Menu` surface and `MenuItem` rows of spec 0002, with `KeyChip` shortcuts, Copy, Cut, Paste, a separator, Clear. Disabled rows use the native disabled look of `design.md`.

**Data model sketch** (no stored model change; spec 0004's model holds every move. One new session value):

| Entity | Field | Type | Notes |
|---|---|---|---|
| `Clipboard` (session store, new) | `mode` | `'copy' \| 'cut'` | `cut` until its first paste, then `copy` |
| | `item` | `Item` | the snapshot: a routine copy as a `RoutineItem`, an event copy as its series `EventItem` |
| | `tasks` | `readonly TaskItem[]` | a Stint's own tasks (`placement.kind === 'stint'`), else empty |
| | `fromDate` | `DateKey` | the day it was copied or cut from (the event copy's date, so a series shifts by the right amount) |
| `SessionState` | `clipboard` | `Clipboard \| null` | null at start; nothing persists |
| `ProcessItem.pauses` | (existing) | `readonly PauseRange[]` | moves write it (AC-7) |

No migration: Phase 1 stores nothing, and feature 27 maps the model.

**State transitions**:
- Drag: idle → pressed → dragging (after 4 px) → dropped (saved) or cancelled (Escape, outside, refused). Pressed and released before 4 px → popup opens.
- Resize: idle → resizing → saved (release) or restored (Escape).
- Clipboard: empty → copy (Copy) or cut (Cut); cut → copy (first paste); copy → copy (another Copy or Cut replaces it).
- Process day move: not started → start day changed; started → resumed (target today) or paused from tomorrow until the target (later day); done or past target → refused.

**Interface surface** (no network API; the pure functions, store actions, hooks and components this adds or changes):

| Name | Kind | Inputs | Output | Notes |
|---|---|---|---|---|
| `DayRef` | type (`src/data/move.ts`) | | `{ date: DateKey, id: string }` | an item as shown on a day (a copy id for routine and event copies) |
| `MoveTarget` | type | | `{ date: DateKey, startMin: Minutes }` | |
| `PasteTarget` | type | | `{ date: DateKey, startMin: Minutes \| null }` | `null` keeps the item's own time |
| `MoveError` | type | | `'not-found' \| 'live-stint' \| 'process-done' \| 'process-past' \| 'not-resizable'` | each has a spoken message (AC-16) in `moveErrorMessage` |
| `applyMove` | pure (`src/data/move.ts`) | `data: { items, rules }`, `ref: DayRef`, `target: MoveTarget`, `today` | `Result<{ items, rules, ref: DayRef }, MoveError>` | per type: plain items change `placement.date` and `startMin`; a block keeps its length (`endMin` follows); a routine copy goes through `moveRoutineCopy`; an event copy through `shiftSeries`; a process through `moveProcess`. Same arrays when nothing changes. `ref` is where the item now shows; a day change gives a task, note or reminder `nextOrderOn` the target day, a time only move keeps `order` |
| `applyResize` | pure | `data`, `ref`, `endMin` | `Result<{ items, rules }, MoveError>` | events (series for a copy) and finished Stints only; clamps per AC-8; lowers `focusedMin` to the new length |
| `moveRoutineCopy` | pure (`src/data/routines.ts`) | `rules`, `items`, `copy: RoutineItem`, `target` | `{ rules, items }` | stores the copy at the target with its `ruleId` and `ruleDate`; if `ruleDate` is in the rule's `skip` (a cut), removes it from `skip` |
| `shiftSeries` | pure (`src/data/events.ts`) | `event: EventItem` (the series), `fromDate`, `target`, `endMin?` | `EventItem` | `placement.date` moves by `target.date − fromDate` days; times as given; returns the new `DayRef` `<seriesId>:<target date>`, the same whether the dragged copy was the series' own first day or a later one; a monthly series moved onto the 29th to 31st follows the existing `isRepeatDay` rule for short months, tested |
| `moveProcess` | pure (`src/data/processes.ts`) | `process`, `fromDate`, `target`, `today` | `Result<ProcessItem, MoveError>` | AC-7. "Resume from D": pauses ending on or before D stay, a pause covering D ends at D (dropped if it starts on D), later pauses go. Target today: resume from today. Later target T: resume from tomorrow, then add `{ from: tomorrow, to: T }` when T is after tomorrow |
| `isProcessShownOn` | pure (changed) | | `boolean` | also true on a date after today that is the `to` of one of its pauses (its return day), unless done |
| `snapMoveStart` | pure (`src/lib/time-grid.ts`) | `startMin`, `travelMin`, `lengthMin: number \| null` | `Minutes` | AC-2; `lengthMin` null for rows (start kept within 0 to 1425) |
| `snapResizeEnd` | pure (`src/lib/time-grid.ts`) | `startMin`, `pointerMin` | `Minutes` | AC-8 |
| `pxToMinutes` | pure (`src/lib/time-grid.ts`) | `designPx` | `number` | `designPx / GRID.hour × 60`, unrounded |
| `applyCopy` | pure (`src/data/clipboard.ts`) | `data`, `ref`, `liveEndMin: Minutes \| null` | `Clipboard \| undefined` | snapshot; a Stint brings its tasks; a live Stint's snapshot gets `endMin` from `liveEndMin` rounded up to 15 (at least 15 after its start) |
| `applyCut` | pure | `data`, `ref` | `Result<{ items, rules, clipboard }, MoveError>` | removes per AC-12 (a routine copy via `removeRoutineDay`); refuses a live Stint and a process |
| `applyPaste` | pure | `data`, `clipboard`, `target: PasteTarget`, `today`, `newId: () => string` | `Result<{ items, rules, clipboard, ref: DayRef }, MoveError>` | cut: reinsert then `applyMove` from `fromDate`, return clipboard as `copy`; copy: build the new item per AC-11 (`order` from `nextOrderOn`), place it with the block clamp of AC-13 |
| `applyClear` | pure | `data`, `ref` | `Result<{ items, rules }, MoveError>` | AC-14, reusing `deleteItem`'s rule and `removeRoutineDay` |
| `itemMenuState` | pure (`src/data/clipboard.ts`) | `item: Item \| undefined`, `clipboard`, `targetDate`, `today` | `{ copy, cut, paste, clear: boolean }` | AC-10; `paste` false when `applyPaste` would refuse |
| `moveItem`, `resizeItem`, `copyItem`, `cutItem`, `pasteItem`, `clearItem` | store actions (`src/data/actions.ts`) | `ref` and target as above | `moveItem` and `pasteItem` return the new `DayRef`, or the `MoveError` | `today` from the session store, ids from `crypto.randomUUID()`; one `setState` per action |
| `useClipboard` | hook (`src/data/hooks.ts`) | | `Clipboard \| null` | for the menu's enabled states |
| `BINDINGS` | table (changed, `src/app/shortcuts/bindings.ts`) | adds `item.copy`, `item.cut`, `item.paste`, `item.clear`, `item.delete`, `item.menu` (`Shift+F10`) (scope `app`, `whileTyping` off) | | chips and `aria-keyshortcuts` read from it |
| shortcut registry | (changed, `registry.ts`) | `run: () => void \| false` | | on `false` no `preventDefault`, the key goes on to the page |
| `ContextMenu` parts | component (new, `src/ui/ContextMenu.tsx`) | Radix `ContextMenu` root, trigger, content, item, separator | | styled as `Menu`; add with the shadcn skill |
| `ItemContextMenu` | component (new, `src/features/item-menu/`) | `children` (the calendar), `onReveal(ref)` | | wraps the calendar slot in `App.tsx`; reads the target on open from the event target |
| `useItemClipboardKeys` | hook (new, `src/features/item-menu/`) | `onReveal` | | registers the five bindings; acts on `document.activeElement`'s `data-item` and nearest `data-column` or `data-day`; returns `false` when neither is focused |
| `menuTarget` | pure (new, `src/features/item-menu/target.ts`) | `{ itemId, date, view, pointerMinute }` read from the DOM | `{ ref?: DayRef, paste: PasteTarget }` | the AC-13 rule in one tested place |
| `dragStep` | pure (new, `src/lib/drag.ts`) | `state: DragState`, `event: { kind: 'move' \| 'up' \| 'cancel', x, y, overDate: DateKey \| null, columnTop: number \| null }`, `scale` | `DragState` | the controller's state machine: `idle` → `pressed { ref, x, y, columnTop, grabTop }` → `dragging { ref, overDate, travelPx }` (after 4 px) → `idle`; `resizing { ref, pointerMin }` for the resize zone. Shared by both grids, tested with plain asserts |
| `useDragController` | hook (new, `src/lib/use-drag-controller.ts`) | the grid body element, `onDrop(ref, target)`, `onResize(ref, endMin)`, `canDrag(id)` | the current `DragState` for the layer only | pointer capture, `elementFromPoint`, Escape, the swallowed click, auto scroll; the only stateful part |
| `keyboardMove` | pure (new, `src/features/week-grid/keyboard-move.ts`) | `key`, `shift`, `mod` | `{ kind: 'move', days, minutes } \| { kind: 'resize', minutes } \| undefined` | AC-15 |
| `LiveAnnouncer` | component (new, `src/ui/LiveAnnouncer.tsx`) + `announce(text)` | | | one `aria-live="polite"` region in the app shell; `announce` sets its text |
| `WeekGrid`, `DayColumn` | changed | | | one delegated `pointerdown` on the grid body starts the controller for a `[data-item]` press (not a checkbox, not a live Stint); the resize zone is a child of the block marked `data-resize`; `DragLayer` (a small child holding the controller state) draws the preview or the resize overlay, so `DayColumn` never renders during a drag; `Shift` and `Mod+Shift` arrows in `handleKeyDown` |
| `MonthGrid`, `DayCard` | changed | | | the same controller on the grid body; the target card comes from `elementFromPoint` → closest `[data-day]`; the drag layer draws the row and the target outline |
| reveal | changed (`src/app/`) | | | the app's one `reveal` takes the latest of the create menu's and the item menu's, so a pasted item is selected and scrolled to (AC-13) |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Drag (week) | target date | `document.elementFromPoint(x, y)` → closest `[data-column]` → its date; none → no target (cancel on release) |
| Drag (week) | travel in minutes | (pointer y − the target column's `getBoundingClientRect().top`) minus the same at the press, in CSS px, divided by the root scale (`rootFontSize / 14`, as `DayColumn`'s click does), then `pxToMinutes`; worked out again every pointer move and every auto scroll frame |
| Drag (week) | new start | `snapMoveStart(item start, travel, length)`; the item's start from `startMinOf` (`src/data/selectors.ts`), length `endMin − startMin` for events and finished Stints |
| Drag (month) | target date | `elementFromPoint` → closest `[data-day]` → its date |
| Drag (month) | start | the item's own `startMin`, unchanged |
| Preview and resize labels | `10:15`, `10:15 – 11:00` | `formatMinutes` (`src/lib/dates.ts`) of the snapped start and end |
| Resize | new end | pointer y relative to the column top (`getBoundingClientRect`), scaled to design px, `pxToMinutes`, `snapResizeEnd(start, minute)` |
| Every move, paste, menu state | today | `useSessionStore.getState().today`, read inside the action |
| Process move | "dragged from" day | the `DayRef.date` of the dragged item (the column or card it was in) |
| Paste by pointer (week) | date, minute | the right clicked `data-column`; minute = `snapDown(yToMinute(y), 15)` from the pointer, as `DayColumn`'s click |
| Paste by pointer (month) or keyboard | date | the card's `data-day`, or the focused item's or day's date; the time is `null` (keep own) |
| Paste | new id | `crypto.randomUUID()` in the store action (as `createItem`) |
| Copy of a live Stint | its length | `liveEndMin(item, clock, now)` (`src/data/stint.ts`), with `clock` from the session store and `now` read once in `copyItem` |
| Paste | `order` | `nextOrderOn(items, date)` (`src/data/create.ts`) |
| Paste of a cut series | day shift | `target.date − clipboard.fromDate` |
| Menu chips | `⌘C` etc. | `BINDINGS` via `KeyChip` |
| Announcement | day and time words | `dayFullLabel` and `formatMinutes` of the result `ref` and start |
| Focus after a drop | the moved item | the `ref` returned by `moveItem` (a copy id `<seriesId>:<date>` for event copies, `routineCopyId` for routines) |

**Key invariants**:
- Every rule is a pure function over `{ items, rules }` and returns new arrays; a refused move returns an error and changes nothing.
- No item crosses midnight: `0 ≤ startMin ≤ 1439`, block `endMin ≤ 1440`, block length at least 15 after a resize (moves keep any existing length).
- A finished Stint's `focusedMin` never exceeds `endMin − startMin`.
- A running or paused Stint never moves, resizes, is cut or cleared.
- A routine rule schedules at most one copy per `ruleDate`, stored or generated.
- A process's pauses never overlap and never start before its start day; `doneOn` is untouched by moves.
- Selection and focus identity stays `(date, id)` (spec 0006); after a move the identity is the returned `ref`.
- `checkFixture` gains: a finished Stint's `focusedMin` is at most its length; a process's pauses are ordered and do not overlap.

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. The clipboard never touches the system clipboard.

**Configuration required**: none.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path: drag a 10:00 to 11:00 event from Monday to Wednesday and 45 px down, it lands on Wednesday 10:30 to 11:30, selected, announced, verifies **AC-1**, **AC-2**, **AC-16**
- Sideways drag of a 10:07 task keeps 10:07; a drag past the bottom stops a 2 hour event at 22:00 to 24:00, verifies **AC-2**
- Escape mid drag and a drop outside the columns both leave the store unchanged; a click under 4 px opens the popup, verifies **AC-1**, **AC-3**
- A running Stint ignores drag and resize, verifies **AC-4**
- Move a generated routine copy to the next day: one stored copy with the old `ruleDate`, no generated duplicate on either day, verifies **AC-5**
- Move a weekly event's copy from Tuesday to Thursday: every copy is on Thursdays; drag the series' own first day, and a monthly series onto the 31st, verifies **AC-6**
- Process: not started moves its start; started dropped on a later day pauses from tomorrow and shows on that day; dropped on today resumes; at 100% to another day is refused and announced, verifies **AC-7**, **AC-16**
- Resize a finished Stint with 50 focused minutes down to 30 minutes: focused 30; resize below 15 stops at 15; past 24:00 stops at 24:00, verifies **AC-8**
- Month: drag a task to a greyed card, it keeps its time on that day, verifies **AC-9**
- Context menu on a live Stint shows only Copy enabled; on empty space only Paste, disabled with an empty clipboard, verifies **AC-10**
- Copy a Stint with two done tasks, paste next week: a planned Stint with two open tasks; copy a routine copy, paste: a plain task, verifies **AC-11**
- Cut an event in this month, go to next month, paste on a card: same id, that day, same time; paste again: a new id, verifies **AC-12**, **AC-13**
- Cut a routine copy, stop the routine before its date, paste: a plain open task shows, verifies **AC-12**
- Resize a block starting at 23:50: the end is 24:00; a drag that auto scrolls lands where the preview showed, verifies **AC-8**, **AC-2**
- Clear a routine copy removes only that day, verifies **AC-14**
- `Shift+ArrowDown` three times moves a task 45 minutes; `Mod+Shift+ArrowDown` lengthens an event by 15; `Alt+ArrowLeft` still does nothing in the grid; `⌘C` with page text selected and no grid focus copies the text, verifies **AC-15**
- Profiler: 20 pointer moves during a drag render no `DayColumn`, verifies **AC-17**

**Files** (target layout):
- `src/data/move.ts` (+ test), `src/data/clipboard.ts` (+ test); changes in `routines.ts`, `events.ts`, `processes.ts`, `actions.ts`, `session-store.ts`, `hooks.ts`, `index.ts`, `fixtures/check-fixture.ts`
- `src/lib/time-grid.ts` (+ tests), `src/lib/drag.ts` (+ test), `src/lib/use-drag-controller.ts`
- `src/features/week-grid/`: `DragLayer.tsx`, `DragPreview.tsx`, `ResizeHandle.tsx`, `keyboard-move.ts` (+ test); changes in `WeekGrid.tsx`, `DayColumn.tsx`, stories
- `src/features/month-view/`: changes in `MonthGrid.tsx`, `DayCard.tsx`, `ItemRow.tsx`, stories
- `src/features/item-menu/`: `ItemContextMenu.tsx`, `useItemClipboardKeys.ts`, `target.ts` (+ test), `index.ts`, stories
- `src/ui/ContextMenu.tsx`, `src/ui/LiveAnnouncer.tsx`
- `src/app/shortcuts/bindings.ts`, `registry.ts`; `src/app/App.tsx`

## Build plan

Facade ordering: the visible week drag first on the in memory store with the simple types, then the special types, then resize, month, the clipboard and keys. Nothing persists (feature 28 does).

1. **Week drag, simple types.** `snapMoveStart` and `pxToMinutes` with tests; `applyMove` for events (one off), finished Stints, tasks, notes and reminders with tests; the `moveItem` action; `dragStep` with tests and `useDragController` on the week grid, `DragLayer` with the preview and its time label, Escape and outside drop, the swallowed click, popup and create menu close on drag start, checkbox and live Stint excluded, auto scroll, focus on the moved item; the AC-17 `Profiler` test written now, so the render budget is proven before more is built on it; stories with play functions. Satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**
2. **Special types.** `moveRoutineCopy`, `shiftSeries`, `moveProcess` and the `isProcessShownOn` change, each with tests; wired through `applyMove`; `checkFixture` additions. Satisfies **AC-5**, **AC-6**, **AC-7**
3. **Resize.** `snapResizeEnd`, `applyResize` with tests; `ResizeHandle` with pointer capture on events and finished Stints, live range, Escape restore; stories. Satisfies **AC-8**
4. **Month drag.** The controller on the month grid, the row following the pointer, target outline, per type rules reused; stories. Satisfies **AC-9**
5. **Clipboard rules.** `Clipboard` in the session store, `applyCopy`, `applyCut`, `applyPaste`, `applyClear`, `itemMenuState` with tests; the store actions and `useClipboard`. Satisfies **AC-11**, **AC-12**, **AC-14**
6. **Context menu.** `src/ui/ContextMenu.tsx`; `ItemContextMenu` wrapping the calendar slot, `menuTarget` with tests, enabled states, key chips, opening by keyboard; the app's reveal fed by paste; stories. Satisfies **AC-10**, **AC-13**
7. **Keys and announcements.** Registry decline (`run` returns `false`) with a test; the five bindings and `useItemClipboardKeys`; `keyboardMove` with tests and the `Shift` and `Mod+Shift` arrows in the grid; `Shift+F10` opening the menu; `LiveAnnouncer` and the messages; stories. Satisfies **AC-15**, **AC-16**
8. **Render budget and docs.** The `Profiler` browser test for drag and resize; `design.md` notes for the preview, resize zone and context menu. Satisfies **AC-17**

## Consequences

**Positive**:
- One set of pure move rules serves drag, keyboard moves and paste, so the three can never disagree.
- Every move has a keyboard path, including resizing a Stint, which had none.
- The clipboard makes the month view useful for planning beyond what is on screen, as the scope asks.

**Negative / tradeoffs**:
- Moving a repeating event's copy moves the whole series, past copies included; you cannot move one day alone until "this day only" is decided.
- No undo: a wrong drag is dragged back, a wrong Clear is gone. Fine while nothing persists; it matters once data is real (feature 28).
- Cut removes at once; switching away and never pasting loses the item.
- `Backspace` and `Delete` clear a focused item with no confirm, as in the MVP.
- The process move rule is the subtlest part (pauses), and the return day showing in the future is a new display rule for processes.
- The drag controller is our own code (pointer capture, auto scroll, Escape, the swallowed click): about 200 lines to own instead of a library, in exchange for exact geometry and the render budget.

**Neutral**:
- The shortcut registry gains a decline path, which any later binding that must let keys through can reuse.
- A new feature folder, `item-menu`, wraps the calendar slot; grids stay unaware of the menu beyond their existing `data-*` attributes.
- A shared `LiveAnnouncer` in `src/ui/` becomes the place for later spoken status messages.

## Follow-up

- [ ] Repeating events, this day only (scope backlog): would change AC-6 from "moves the series" to a choice.
- [ ] Drop a task onto a Stint, a routine or a processes row (MVP, spec 0012 Follow-up): needs a drop target that is an item, not a time.
- [ ] Drag a backlog task from the Plan panel onto a day (feature 22): it gets the drop time (spec 0006 Follow-up).
- [ ] Touch drag (press and hold), with the phone day list (feature 21).
- [ ] Drag from the month day popover, and dragging past the week's edge to the next week.
- [ ] Undo for move, cut and clear, once data persists (feature 28).
- [ ] Editing a Stint's start and end in its popup, with feature 30.
- [ ] Drag, resize and context menu states in Figma, if you want them designed beyond `design.md`.
- [ ] Reordering a Stint's tasks by their grip (spec 0011 Follow-up), with `@dnd-kit/sortable` (installed, unused by this feature).
- [ ] `/sync`: add the `item-menu` feature and the move rules to the context files.
- [ ] `/sync`: spec 0001's "Drag and resize" row names `@dnd-kit/core` for moving; this spec moves grid drags to a pointer controller of our own (dnd-kit stays for list reordering).
