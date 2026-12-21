# Review, feat/move-resize-grid, 2026-12-17

**Reviewed by**: Claude Opus 5.5 (fresh review agent; author on another session)
**Scope**: 57 files, branch vs main (feature 20 only: `git diff 5a60597~1 HEAD -- src design.md`)
**Verdict**: Changes requested

## Summary
This change adds drag to move and resize on the week grid, drag between month cards, an in memory clipboard with Copy, Cut, Paste and Clear (context menu and keys), keyboard moves and live region announcements (spec 0015). The move rules are pure functions over `{ items, rules }` with good unit coverage, and the drag controller keeps pointer moves inside `DragLayer` as AC-17 asks. `tsc -b`, ESLint on the touched folders and `npm run test:unit` (953 tests) all pass. Three problems stand out. When a drag is cancelled with Escape, the release afterwards still opens a popup or the create menu. A menu opened with `Shift+F10` pastes at the focused element's bottom edge instead of at the item's own time. The spoken announcements report the time that was asked for, not the time the item actually got.

## Major

### 🟠 After an Escape cancel, the release click opens a popup or the create menu, `src/lib/use-drag-controller.ts:98-105`
**Problem**: The click swallow is added in `finish` and removed with `setTimeout(…, 0)`. That only works when `finish` runs from the `pointerup`, where the click comes in the same task. With Escape, `finish` runs on the `keydown`. The timeout has already fired before the user lets go of the mouse, and the `pointerup` listener is gone too. The click that follows the release is dispatched normally. Released over the original item, it opens the item popup. Released on empty space in the same column (the column is then the common ancestor), `DayColumn.handleClick` opens the create menu at that point.
**Why it matters**: This goes against AC-1 and AC-3, and the spec decision that the click ending a drag is swallowed. A user who presses Escape to back out gets an unexpected popup or create menu. `DragEscapeRestores` releases over the item but never checks that no popup opened, so the story stays green.
**Suggested fix**: On a cancel that happens while the button is still down, keep a one shot `pointerup` listener that installs the click swallow, and remove that listener on the next pointerdown. Add a check to `DragEscapeRestores` that no dialog or create menu is open after the release.

### 🟠 A menu opened with `Shift+F10` pastes at the element's bottom edge, not at the item's own time, `src/features/item-menu/ItemContextMenu.tsx:136-142` with `read-input.ts:16-19`
**Problem**: `item.menu` dispatches a synthetic `contextmenu` at `box.left, box.bottom`. `handleContextMenu` (line ~103) then passes those coordinates to `readInput` as a pointer, so in the week view `pointerMinute` is the minute at the focused element's bottom edge. With a focused empty column that is about 24:00, so Paste lands at 23:45 (a block is clamped to end at 24:00). With a focused item it lands near the item's end time. The native context menu key goes through the same path.
**Why it matters**: AC-13 says that by keyboard, the paste lands on the focused day at the pasted item's own time. Keyboard users get the wrong time with no hint. The Paste key path (`focusedInput`, no point) is correct, so the two keyboard routes disagree.
**Suggested fix**: Mark the synthetic event, for example with a module flag or a `data-` marker set just before dispatching, and treat it like a keyboard open. When `event.button !== 2` or the coordinates come from a keyboard open, pass `undefined` as the point to `readInput`. Add a story: focus a column, press `Shift+F10`, choose Paste, and check that the item keeps its time.

### 🟠 Announcements report the requested change, not what happened, `src/ui/drag/apply-drop.ts:19-23`, `src/features/week-grid/WeekGrid.tsx:314,319`, `src/features/item-menu/ItemContextMenu.tsx:91`
**Problem**: `applyDrop` builds the message from `outcome.target.startMin` and `outcome.endMin`, not from the stored result. Keyboard moves and resizes pass raw values (`start + 15`, `start + length + 15`), and `applyMove` or `applyResize` then clamps or snaps them. Examples:
- `Shift+ArrowDown` on a 23:45 row says "…, 24:00", and on a 22:00 to 24:00 block it says 22:15, while nothing moved.
- `Mod+Shift+ArrowDown` on an event ending at 10:52 says "Ends at 11:07", but the end is snapped to 11:00. At 24:00 it says "Ends at 24:15". On a 15 minute block, `Mod+Shift+ArrowUp` says "Ends at" the start time, while the block stays at 15 minutes.
- A drop on the same slot, or a month drop on its own card (AC-9: "changes nothing"), still says "Moved to …".
- Paste announces `at.paste.startMin ?? own`, but a block is moved earlier by `pasteStart` so it ends by 24:00.

**Why it matters**: AC-16. For screen reader users this region is the only feedback on keyboard moves, and at the day edges it states something false.
**Suggested fix**: Have `moveItem`, `resizeItem` and `pasteItem` return the resulting start and end (or the moved item) next to the `ref`, plus a `changed` flag. Announce from those values, and say nothing, or a short "No change", when nothing changed. Add a unit test for the message at a clamp.

## Minor

### 🟡 A refused Cut or Clear says the wrong thing and still moves focus away, `src/data/clipboard.ts:86`, `src/features/item-menu/ItemContextMenu.tsx:93-98`
**Problem**: `⌘X` on a focused process reaches `applyCut`, which returns `'not-found'`, so the user hears "That item is gone". For a cut or clear on a live Stint, `act` calls `focusDay(at.input)` even when the result is an error, so focus leaves the item that is still there.
**Suggested fix**: Decline `⌘X` in `withItem` when the item cannot be cut (use `itemMenuState`), or add a `MoveError` such as `'process-cut'`. Only call `focusDay` when the result is ok.

### 🟡 Focus after Cut or Clear from the menu is likely lost, `src/features/item-menu/ItemContextMenu.tsx:98,155-160`
**Problem**: `focusDay` runs inside the item's `onSelect`, while the Radix menu is still open and its FocusScope traps focus. The content also stays mounted for `animate-popup-out`. The trap probably pulls focus back into the menu. Then `onCloseAutoFocus` is prevented (`returnFocus` is false), and focus ends up on `body`. I have not confirmed this in a browser.
**Suggested fix**: Store the element to focus in a ref and focus it in `onCloseAutoFocus` for every action. Add a story that checks `toHaveFocus` after Cut and after Clear from the menu.

### 🟡 The menu on a live Stint still offers Paste, `src/data/clipboard.ts:211`
**Problem**: AC-10 says a running or paused Stint offers only Copy, but `itemMenuState` returns `paste` for it, so with a full clipboard Paste is enabled there. The unit test only checks this with an empty clipboard.
**Suggested fix**: Return `paste: false` for a live Stint, or record in the spec that Paste over any item is fine.

### 🟡 `src/ui/` now holds writes and data reads, `src/ui/drag/apply-drop.ts:1`, `src/ui/drag/DragLayer.tsx:2`
**Problem**: These are the first `src/ui` modules to import `@/data`. `applyDrop` calls the `moveItem` and `resizeItem` actions, and `DragLayer` reads `useItem` and `useProjects`. Under AGENTS.md, `src/ui` may take hooks, types and pure helpers from `@/data`, not write actions, and it is the design system layer. The spec planned the drag layer inside the feature folders.
**Suggested fix**: Move `applyDrop` (and possibly `DragLayer`) to `src/app/` or `src/lib/`, or pass the save callback in from the grids so `src/ui` stays presentational.

### 🟡 Monthly short month moves can leave focus waiting forever, `src/data/events.ts:93-99`, `src/features/week-grid/WeekGrid.tsx:234-242`
**Problem**: `shiftSeries` returns `eventCopyId(id, target.date)` even when the shifted series has no copy on that date. Example: a monthly series on Jan 31 shows on Feb 28; dragging that copy to Feb 27 shifts the series to Jan 30, and the February copy is still on Feb 28. The user hears "Moved the whole series to …27" and the returned ref names a copy that does not exist. In `WeekGrid` the `landed` ref is only cleared once the button is found, so it stays pending and can later steal focus if that id ever appears.
**Suggested fix**: In `shiftSeries`, check `hasCopyOn` for the target and report a no-op or refusal when it fails. Clear `landed` after one attempt, as `MonthGrid` does.

### 🟡 Gaps in test coverage, `src/data/processes.ts:37-68`, `src/data/fixtures/check-fixture.ts:79-86`, `src/lib/use-drag-controller.ts`
**Problem**:
- `resumedFrom` handles four kinds of pause (kept, ended at D, dropped, open ended). Only "open pause resumed today" is tested, and there is no test for a later move from the return day.
- The new future return day branch of `isProcessShownOn` has no direct test in `processes.test.ts`.
- The new `checkFixture` pause invariants are not tested.
- The controller's swallowed click, drop outside every column and auto scroll are not checked by any story. AC-17's budget is covered.
- Month and day popover menu paths, and `Shift+F10`, have no story.

**Suggested fix**: Add plain input and output tests for `moveProcess` with several pauses and for the return day rule. Add stories for the click after a drop and for `Shift+F10`.

## Nits
- ⚪ `src/lib/use-drag-controller.ts:188-191`: Escape is also taken while the item is only pressed (under 4 px), which blocks the grid's own Escape while the mouse is held.
- ⚪ `src/lib/use-drag-controller.ts:92`: `document.body.style.cursor` is reset but never set, so the `ns-resize` cursor is lost once the pointer leaves the resize zone during a resize.
- ⚪ `src/index.css:230-240`: the resize bar uses raw `16px`, `2px` and `bottom: 2px`, while the rest of the grid uses rem from design px, so it does not scale with the root size.
- ⚪ `src/data/move.ts:14,24-27` and `src/data/clipboard.ts:29-42,100-105`: `DAY_END` and `STEP`, the block length and the in-day clamp are duplicated between `move.ts`, `clipboard.ts`, `time-grid.ts` and `events.ts`. Share one helper.
- ⚪ `src/data/clipboard.ts:144`: the `item.endMin ?? startMin + STEP` fallback mixes the target start with the item's start. It cannot happen after `snapshotOf`, so drop it.
- ⚪ `src/ui/drag/apply-drop.ts:12`: `!= null` (loose equality). Use `!== undefined && … !== null`, or `findEvent(…)?.repeat ?? null`.
- ⚪ `src/data/actions.ts:296,306`: the return types are written out inline instead of `Result<DayRef, MoveError>`, which the sibling actions use.

## Strengths
- The move rules (`applyMove`, `applyResize`, `applyCut`, `applyPaste`, `applyClear`, `moveProcess`, `moveRoutineCopy`, `shiftSeries`) are pure, return results instead of throwing, end in exhaustive `never` checks, and are tested on deep frozen input. Drag, keys and paste all share one rule set, as the spec intended.
- The render budget holds by design. `DragLayer` alone holds the pointer state and marks the dragged item and target card through DOM attributes, and a `Profiler` browser test proves it for both drag and resize.
- The decline path in the registry (`run` returns `false`) is small, has a test, and correctly leaves page copy working outside the grid.
- The process move rules (resume, pause from tomorrow until the return day, the empty pause so tomorrow shows) follow the spec closely, and `checkFixture` gains the matching invariants.

## Test coverage
Unit tests cover the snap helpers, `dragStep`, `menuTarget`, the announcement strings, and the main paths of move, resize and the clipboard, including series, routine copies, Stint tasks, a cut routine whose rule no longer covers its date, and the 24:00 clamp. Stories cover a week drag, an Escape cancel, a resize, a month drag, the menu's copy and paste, the clipboard keys, declining outside the grid, keyboard moves and an announcement. A browser test covers AC-17.

Not covered:
- the click after an Escape cancel (a bug, see above);
- a keyboard opened menu's paste target (a bug);
- announcements at clamps (a bug);
- `resumedFrom` with several pauses;
- the return day display rule on its own;
- the `checkFixture` pause checks;
- month and day popover menu paths;
- focus after Cut or Clear from the menu.
