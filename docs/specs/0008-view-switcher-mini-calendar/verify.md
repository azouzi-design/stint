# Verify: View switcher & mini calendar · spec 0008 · updated 2026-12-15
_Steps derived from spec 0008 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones. Run `npm run dev` with no `.env.local` (fixtures)._

## UI / manual
- [ ] On week view, press `C` → the panel opens above the date range button: calendar card, Weekly / Monthly with `W` `M` chips, Today with a `T` chip, no header or close button; compare with Figma `2615:14324` → AC-1
- [x] Look at the open calendar → the view's month, six weeks, Monday first, today as a dark chip, other months grey, the shown week on a light band, focus on the view's date → AC-3
- [x] Press `M`, then `W`, then `T` (and click Weekly, Monthly, Today) → the view switches or jumps to today, the panel stays open, the label updates, the calendar follows the view's date → AC-2
- [x] Open the panel from a date in another month (`?date=2027-03-10`), press `T` → the calendar shows December 2026 and focus lands on today, not on the page → AC-2
- [x] Click the next and previous month arrows → only the calendar's month changes; the view, the label and the URL stay the same → AC-4
- [x] Open `?date=2100-12-31`, press `C` → the next month arrow is disabled and `→` on 31 Dec 2100 does nothing; same at January 1970 with the previous arrow → AC-4, AC-6
- [x] Click a day (also one from another month) → the view moves to that day in the same view, the panel closes, focus is on the date range button, the label is right (3 Dec in week view → `30 Nov-6 Dec 2026`) → AC-5
- [x] With the keyboard: `←` `→` `↑` `↓`, `Home`, `End`, `PageUp`, `PageDown` move focus between days and switch the shown month when needed, without moving the view; `Enter` or `Space` picks → AC-6, AC-5
- [x] Press `C`, then `Escape`, then click outside → each closes the panel; `C` and `Escape` focus the button, a click outside leaves focus where you clicked → AC-7
- [x] On month view, open the panel → every day of the shown month sits on the band, rounded at each row's ends → AC-3
- [ ] With a screen reader or the accessibility tree: the grid is named after the month, days read like `Wednesday 16 December 2026, today`, the shown days are selected, weekday headers read full names, the month name is announced when it changes → AC-8

## Commands
- [x] `npx vitest run --project unit src/features/date-range` → 13 tests pass → AC-3, AC-4, AC-6, AC-8
- [x] `npx vitest run --project storybook src/features/date-range src/ui/PopupShell.stories.tsx src/app/App.stories.tsx` → all stories pass with the a11y addon → AC-1 to AC-8
- [x] `npx tsc -b && npm run build` → clean → all

## Acceptance-criteria coverage
- AC-1 … panel step, `Open` story · AC-2 … W/M/T steps, `SwitchAndToday` story · AC-3 … calendar and month view band steps, `Open` story, `calendarWeeks` and `bandPlace` tests · AC-4 … arrows and edge steps, `BrowseMonths` and `SupportedEdge` stories, `shiftMonth` tests · AC-5 … click and Enter steps, `PickADay` and `Keyboard` stories · AC-6 … keyboard and edge steps, `Keyboard` story, `moveDay` tests · AC-7 … close step, `SwitchAndToday` story and the App shell stories · AC-8 … screen reader step, a11y addon on every story, `dayButtonLabel` test
