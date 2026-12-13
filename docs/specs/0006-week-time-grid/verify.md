# Verify: Week time grid · spec 0006 · updated 2026-12-13
_Steps derived from spec 0006 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._
## UI / manual
- [ ] Open the app at 1440 × 880 in week view → 60 wide gutter, 48 tall sticky header, seven equal columns, 88 px per hour, 00:00 to 24:00 scrolls inside the card, no sideways scroll (also at 768 with Plan open) → AC-1
- [ ] Read the day headers → `Mon 12` style, today has the inverse chip; leave the tab open past midnight → chip moves → AC-2
- [ ] Check the fixture week → events and Stints are blocks as tall as their length, tasks and reminders 20 tall rows, notes 40 tall with a body line; the live Stint grows each minute → AC-3
- [ ] Look at each item type → right icon, one line title with ellipsis, project tint or muted, `untitled` in tertiary → AC-4
- [ ] Open the overlap day → later start on top, shifted right 16 px per level, at most 3 → AC-5
- [ ] Open the busy and overlap days → no title line is covered; rows stack downward; items pushed past 24:00 stack up from it → AC-6
- [ ] This week shows the now line (faint across, dark over today with a tick, under items) and bold time in the gutter; another week shows neither → AC-7
- [ ] Reload, then go to month and back → grid is scrolled so now sits a third down; ← → T keep the scroll → AC-8
- [ ] Tab into the grid → one stop only; ↑ ↓ Home End ← → move as described; ← on Monday goes to last Sunday; Alt+← is left to the browser; `T` from another week keeps focus in the grid → AC-10
- [ ] Click an item → selected, focused, seam called once; click empty space → clears and reports a 15 minute slot; Escape clears without closing the Plan panel → AC-11
- [ ] Inspect names with a screen reader or the accessibility tree → names match the AC-12 examples → AC-12
- [ ] Watch the grid over a minute change in React DevTools Profiler → only the now line, gutter and live Stint column render → AC-13
## Commands
- [ ] `npm test` → all unit and story tests pass → AC-9, AC-14
- [ ] `npx tsc -b` → a day task with `startMin: null` is rejected → AC-9
## Acceptance-criteria coverage
- AC-1 … step 1 · AC-2 … step 2 · AC-3 … step 3 · AC-4 … step 4 · AC-5 … step 5 · AC-6 … step 6 · AC-7 … step 7 · AC-8 … step 8 · AC-9 … commands · AC-10 … step 9 · AC-11 … step 10 · AC-12 … step 11 · AC-13 … step 12 · AC-14 … `npm test`
