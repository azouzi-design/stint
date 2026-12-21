# Verify: Stint block & Stint popup · spec 0011 · updated 2026-12-16
_Steps derived from spec 0011 acceptance criteria and its Value sourcing table. `/check verify` runs these; `/test` locks the durable ones._

The dev server runs on fixtures built from the real clock. The live Stint started 25 minutes before the page loaded, so its chips appear about 8 minutes later (the block reaches 48 px). Set a fixed clock in the browser to check times exactly.

## UI / manual
- [x] Week view: a finished Stint is filled with its project tint and shows focused time and `done/total` at the bottom left → AC-1
- [x] A Stint with no project or a deleted one is gray; one with no tasks has no tasks chip; a new one from the grid has no chips at all; a 30 minute one shows only its title → AC-1
- [x] The running Stint is black with `focused/planned` (once 48 px tall) and the chip moves each minute with the block → AC-2
- [x] A paused Stint is gray, reads `(paused) <name>`, and its focused time holds still → AC-3
- [x] Month view: the live Stint's row is black or gray, with no chips; finished rows are unchanged → AC-4
- [x] `Tab` and arrow to each Stint state: the focus glow shows, and a selected black block has a white inner ring → AC-5
- [x] Screen reader name of each state matches the order type, title, time, state, focused, tasks, project (no focused part for the live one in the month) → AC-6
- [x] Click a Stint (week, month row, day popover row) → popup beside it; click an event → the event popup replaces it; `Escape`, close, click outside and a view change close it → AC-7
- [x] With no Stint running, create a Stint from an empty slot → popup opens with `Name this Stint` focused → AC-7, AC-9
- [x] Compare the popup with Figma `overlay-stint` (`2618:2362`) → AC-8
- [x] Type a name → the block follows each key; clear it → `untitled`; it stops at 80 characters → AC-9
- [x] Check and uncheck a task → struck through, both counts follow; clear a task and leave its line → gone; clear it and `Shift+Tab` to its own checkbox → stays; `Enter` moves down → AC-10
- [x] Add with `Enter`; leave text in the add line and press `Escape` → added; with more than 8 tasks the box scrolls and the add line stays in view → AC-11
- [x] Write notes, close and reopen → kept; reload → fixtures again → AC-12, AC-17
- [x] Bottom row: finished shows time, `done/total`, `09:00 - 09:50`; live shows `25m/50m` style, ticking each minute, and `10:05 - now` → AC-13
- [x] Heart: pick a project → a finished block retints; a running or paused block stays black or gray → AC-14
- [x] `⋯` → `Delete Stint` removes it and its tasks and focus goes to the day; disabled on the live Stint → AC-15
- [x] `Tab` order: title, heart, `⋯`, close, each checkbox and text, add line, notes; `W`, `M`, `K` do nothing inside → AC-16

## Value sourcing (vary the input, check the output)
- [x] Tone comes from the Stint's own status: finished, running and paused scenarios each look different → AC-1 to AC-3
- [x] Finished focused time comes from the Stint (47m on `Write the research brief`), live from the clock (pause holds it) → AC-2, AC-13
- [x] Tasks chip and cell come from the Stint's tasks: add, check, clear and watch both change → AC-10, AC-11
- [x] Chips depend on block height: a Stint under 48 px has none → AC-1
- [x] A new task takes the Stint's project; the delete item is enabled only for a finished Stint → AC-11, AC-15

## Commands
- [x] `npm test` → all unit and story tests pass → AC-18
- [x] `npm run lint && npm run build` → clean → AC-18

## Acceptance-criteria coverage
- AC-1 to AC-5 … block steps · AC-6 … name step · AC-7 … open steps · AC-8 to AC-16 … popup steps · AC-17 … reload step · AC-18 … commands
