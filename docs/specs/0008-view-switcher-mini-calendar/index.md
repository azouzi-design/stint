# 0008 · View switcher & mini calendar

**Status**: Accepted
**Date**: 2026-12-15
**Authorized by**: Ahmed Azouzi, during /develop

## Owed decision
How the mini calendar inside the date range popover looks and behaves. The Figma frame `Interaction Calendar` (`2615:14322`, panel `2615:14324`) draws the panel, the Weekly / Monthly switch and the Today button, but leaves the month calendar as a `Month calendar` placeholder, with the note "a simple and minimalistic calendar that allows user to click through the months and days to move around more freely". Spec 0005 already settled the state, URL, history and the `C` `W` `M` `T` bindings; only the calendar's look and the behaviors below were open.

## Assumption built on
- **Panel** (Figma `2615:14324`): a 298 wide popup, `p-6`, `gap-6`, radius 16, `border`, `shadow-overlay`, with no header (the title `Date range` stays for screen readers only, no close button). Inside: the calendar card, then a row with the 192 wide Weekly / Monthly `SegmentedControl` (`W`, `M` chips) on the left and an outline `Today` button (`T` chip) on the right. It opens above the date range button, aligned to its start.
- **Calendar card**: `background`, `border`, radius 12, `shadow-sm`, padding 6. A 36 tall header with the month name (`December 2026`, `text-13 font-medium`) and two ghost icon buttons, previous and next month (`chevron-left`, `chevron-right`). Then a 24 tall weekday row `M T W T F S S` (Monday first, `text-12 font-medium`, `foreground-tertiary`, full names for screen readers), then always six weeks of 28 tall day buttons, 2 apart (`text-12 font-medium`, radius 8), so the card never changes height between months.
- **Day marks**: days of the shown month in `foreground`, days of other months in `foreground-tertiary` (still clickable, so they keep readable contrast). The days the calendar currently shows (`visibleRange(view, date)`: the week in week view, the month in month view) sit on a `muted` band, rounded at the band's ends on each row. Today is an `inverse` chip (`rounded-8`), as in the month view. Hover is `border` fill.
- **Month arrows**: move only the shown month of the mini calendar, never the view. They stop at January 1970 and December 2100 (the supported window of spec 0005).
- **Which month is shown**: the month of the view's date when the popover opens, and again whenever the view's date changes while it is open (`T` brings it to today's month).
- **Picking a date**: click, `Enter` or `Space` on a day sets the view's date to that day (the view stays week or month), closes the popover and returns focus to the date range button. A day outside the shown month works the same way.
- **Keyboard**: the day grid is one Tab stop (roving focus). `←` `→` move one day, `↑` `↓` one week, `Home` / `End` to Monday / Sunday, `PageUp` / `PageDown` one month; a move into another month changes the shown month. Moves stop at the 1970 to 2100 edges. These keys never reach the app's `←` `→` bindings (the date range scope is on top, and the grid marks them handled). Focus starts on the view's date when the popover opens. `W` `M` `T` `C` keep the spec 0005 behavior.
- **Names**: the grid is labeled with the shown month; each day button is named `Monday 14 December 2026`, with `, today` added for today, and the days in the shown range are marked selected. The month name is announced when it changes.

## Code area
- `src/features/date-range/` (new): `DateRangePopover`, `MiniCalendar`, pure helpers in `mini-calendar.ts` with tests, stories
- `src/ui/PopupShell.tsx`: a header less option and the `calendar` width
- `src/app/App.tsx`, `src/app/index.ts`: swap the stub for the popover, export `isSupportedDate`
- `src/app/shell/stubs/DateRangeStub.tsx`: removed
- `src/index.css`, `design.md`: the `popup-calendar` width token and a short mini calendar section

## Requirements
- **AC-1**: `C` or a click on the date range button opens the panel as in Figma `2615:14324`: the calendar card, Weekly / Monthly with `W` `M` chips, Today with a `T` chip. The switch shows the current view.
- **AC-2**: `W`, `M` and `T` (and clicks on Weekly, Monthly, Today) switch the view or jump to today and keep the panel open; the date range label updates; the mini calendar follows the view's date.
- **AC-3**: The calendar shows the view's month on open, six weeks, Monday first, today marked, other months greyed, and the shown range on a band.
- **AC-4**: The month arrows change only the shown month, never the view or the URL, and stop at January 1970 and December 2100.
- **AC-5**: Picking a day (click, `Enter`, `Space`) moves the view to that day in the same view, closes the panel and focuses the date range button. The label is correct for the new date.
- **AC-6**: Arrow keys, `Home`, `End`, `PageUp`, `PageDown` move focus between days as listed above, switching the shown month when needed, without moving the view.
- **AC-7**: `C` or `Escape` closes the panel and focuses the button; a click outside closes it (spec 0005 AC-2 and AC-9 still hold).
- **AC-8**: The grid and its days have accessible names, today and the shown range are exposed, contrast is AA, and the a11y addon passes on the stories.

## Ratify
This decision was recorded by /develop, not deliberated. Run `/architect view switcher & mini calendar`
to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
