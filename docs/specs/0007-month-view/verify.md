# Verify: Month view · spec 0007 · updated 2026-12-13
_Steps derived from spec 0007 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._
## UI / manual
- [ ] Open the app at 1440 × 880 and press `M` → seven columns Monday to Sunday, 8 px gaps, no weekday header, 5 rows for December 2026 filling the card, label `December 2026`, no sideways scroll (also at 768 with Plan open) → AC-1
- [ ] Go to August 2026 (6 rows) and February 2027 (4 rows) → rows share the height; shrink the window until rows hit the minimum → the grid scrolls inside the card → AC-1
- [ ] Look at the cards → day number top left, today in the inverse chip, greyed cards for 30 Nov and 1 to 3 Jan with faded items; leave the tab open past midnight → chip moves → AC-2
- [ ] Read a day with items → every type as a 20 px row, icon, one line title, project tint or muted, `untitled` in tertiary, no times → AC-3
- [ ] Find the busy day → 4 rows and `+5 items` at 1440 × 880; resize the window → the number of rows and `N` change, `N` is never 0 or 1 → AC-4
- [ ] Click `+N items` → popover titled with the full date, every item with its start time; focus on the first row, `↓` moves, `←` does not move the grid; click `+N items` again → closes without flicker; `W` does nothing; `Escape` closes and focus is on the day card; Enter on an empty day → `Nothing on this day` → AC-5
- [ ] Click an item in a card and in the popover → selected, seam called once, popover stays open; click empty space → selection clears, that day becomes the focused day, seam gets now rounded down to 15; click empty space on a greyed card → nothing; click a greyed item → selected, seam called, month stays → AC-6
- [ ] Tab into the grid → one stop on the view's date; arrows, Home, End, Page Up, Page Down move as described; `→` on 31 December shows January with the 1st focused; a held `→` stops at month end; `Alt+←` is left to the browser; click an item then press `Enter` → the item, not the day popover; `T` from another month keeps focus in the grid; then `W` opens the focused day's week → AC-7
- [ ] Move with the arrows across ten days, then press Back → you return to the previous month or view, not the previous day → AC-8
- [ ] Inspect names with a screen reader or the accessibility tree → grid, day, item, `+N` and popover names match AC-9 → AC-9
- [ ] Watch a minute change and one `→` in React DevTools Profiler → nothing renders on the tick; the root and two cards render on the move → AC-11
## Commands
- [ ] `npm test` → all unit and story tests pass, week grid tests and stories unchanged → AC-10, AC-11, AC-12
- [ ] `npx tsc -b` and `npm run lint` → clean, no feature imports another feature's internals → AC-10
## Acceptance-criteria coverage
- AC-1 … steps 1, 2 · AC-2 … step 3 · AC-3 … step 4 · AC-4 … step 5 · AC-5 … step 6 · AC-6 … step 7 · AC-7 … step 8 · AC-8 … step 9 · AC-9 … step 10 · AC-10 … commands · AC-11 … step 11, `npm test` · AC-12 … `npm test`
