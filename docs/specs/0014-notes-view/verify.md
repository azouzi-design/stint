# Verify: Notes view · spec 0014 · updated 2026-12-17
_Steps derived from spec 0014 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual
- [x] Open `/?panel=notes` at 1440 wide → dialog 1108 by 660 on a veil, header `Notes` with `⋯` and close, list card 240 wide, detail card beside it → AC-1
- [x] Read the list → every day and Plan note, newest first, one `MMM yyyy` header per month; a week note reads `Week · Dec 14 – 20`, a month note `Month · December` → AC-2
- [x] Make a note from the grid with only a body, and one with nothing → rows show the body text and `untitled` → AC-2
- [x] With no `note` in the address → the first note is shown; `Enter` in the title moves to the end of the body; `Escape` closes (an open `⋯` menu closes first) → AC-3
- [x] Change a title and body, look at the list, close → the row, the week grid item and the month card show the new text → AC-4
- [x] Click a row → address gains `note=<id>` with no new back step; click the first row → `note` is removed → AC-5
- [x] `Tab` to the list, `↓` across a month, `End`, `Home`, `Enter` → selection follows focus, `Enter` lands in the title → AC-6
- [ ] Note popup `⋯` → `Open in Notes` (week view and month day popover) → popup gone, that note selected and its row focused → AC-7
- [x] Reload on `?panel=notes&note=<id>` → that row focused and scrolled into view → AC-8
- [x] Close by `Escape`, close button and veil → `panel` and `note` leave the address, focus on the grid note (or the calendar if it is gone); `S`, `W`, `K` do nothing while open, `⌘P` still pauses a running Stint → AC-9
- [x] `⋯` → `Delete note` on a middle note, the last one, then all → next below, else above, gets focus; empty state with `⋯` off → AC-10, AC-11
- [x] Load `?panel=notes&note=gone`, `?note=x`, `?panel=notes&note=a%20b` → first note or plain calendar, bad `note` removed by replace → AC-12
- [x] At 768 wide → dialog fits, nothing overlaps, titles and dates truncate → AC-13

## Value sourcing
- [x] Add a note on another day → it appears in its date order, under that day's month → order, month
- [x] A week Plan note whose week crosses a year → `Week · Dec 28 – Jan 3` (unit test) → date line
- [x] Title of spaces only with a body → the row shows the body → row label
- [x] Open from the popup of an older note → that note, not the first, is selected, and close returns focus to it → open from popup, focus return

## Commands
- [x] `npm test` → all pass, including `App/Notes view` stories and their a11y checks → AC-14
- [x] `npm run lint && npm run build` → clean → AC-14

## Acceptance-criteria coverage
- AC-1 to AC-13 are covered by the UI steps above · AC-14 by the commands
