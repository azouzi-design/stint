# Verify: Move and resize on the grid · spec 0015 · updated 2026-12-17
_Steps derived from spec 0015 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual
- [ ] Week: press an event, move 4 px or more, a half opacity original and a preview with its new time show; release over another day and 45 px lower → it lands there 30 minutes later, selected and focused, no popup → AC-1, AC-2
- [ ] Week: a press released before 4 px opens the popup as before; a right click selects and focuses the item without a popup → AC-1
- [ ] Week: Escape mid drag, or release outside every column → the item is back unchanged; a running Stint cannot be dragged; the checkbox on a row never starts a drag → AC-3, AC-4
- [ ] Week: drag near the top or bottom edge → the grid scrolls and the preview stays under the pointer → AC-3
- [ ] Week: move a routine copy one day → one copy at the new place, no second copy on the old or new day → AC-5
- [ ] Week: move a weekly event's later copy two days → every copy moves two days later → AC-6
- [ ] Week: drag a started process to a later day → it shows there and is paused in between; a finished process snaps back with the spoken reason → AC-7, AC-16
- [ ] Week: stretch an event and a finished Stint by the bottom edge → 15 minute steps, minimum 15, maximum 24:00; a Stint's focused time drops to fit → AC-8
- [ ] Month: drag a row to another card, a greyed one too → the card shows the ring, the row keeps its time on the new day → AC-9
- [ ] Right click on an item, on empty space, on a running Stint and on a process → the rows in AC-10; Shift+F10 opens it from the keyboard → AC-10
- [ ] Copy, cut and paste a task, Stint with tasks, routine copy, repeating event and process, to another week → the results in AC-11, AC-12, AC-13 → AC-11, AC-12, AC-13
- [ ] Clear a routine copy, a repeating event and a process → AC-14
- [ ] Focus an item: Shift+arrows move it, Mod+Shift+Up/Down changes a block, Mod+C/X/V and Backspace work; page text copy still works with no calendar focus → AC-15
- [ ] A screen reader or the live region says the words of AC-16 after each action → AC-16

## Commands
- [x] `npm run test:unit` → pass → AC-2, AC-5 to AC-8, AC-11 to AC-15
- [x] `npx vitest run --project hooks src/features/week-grid/drag-render.browser.test.tsx` → no `DayColumn` renders on pointer moves → AC-17
- [x] `npx vitest run --project storybook src/features/week-grid src/features/month-view src/features/item-menu` → pass → AC-1 to AC-16

## Acceptance-criteria coverage
- AC-1 to AC-4 · week drag stories and unit tests · AC-5 to AC-7 · `move.test.ts` · AC-8 · resize story and `move.test.ts` · AC-9 · month story · AC-10 to AC-14 · `clipboard.test.ts`, item menu stories · AC-15 · `keyboard-move.test.ts`, item menu stories · AC-16 · `announcements.test.ts`, story · AC-17 · `drag-render.browser.test.tsx`
