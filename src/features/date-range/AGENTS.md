# Date range

The date range panel in the bottom bar: a mini calendar to jump to any day, Weekly / Monthly, and Today. Spec: [0008](../../../docs/specs/0008-view-switcher-mini-calendar/index.md). The view state, URL and the `C` `W` `M` `T` bindings come from spec 0005 (`src/app/view/`, `src/app/shortcuts/`).

## Files

- `DateRangePopover.tsx`: the panel (a header less `PopupShell`). Owns the `dateRange.*` shortcuts and the Today press counter.
- `MiniCalendar.tsx`: the month card, month arrows, roving focus day grid and the band for the shown range.
- `mini-calendar.ts`: pure helpers (`calendarWeeks`, `shiftMonth`, `moveDay`, `bandPlace`, `dayButtonLabel`); `mini-calendar.test.ts` covers them.
- `DateRangePopover.stories.tsx`: play function stories for the flows (the AC tags are in the story comments).

## Rules

- The arrows and keys browse months without moving the view; only a pick moves it, then the panel closes and focus returns to the date range button.
- Browsing state restarts when the view's date changes or Today is pressed. `todayJumps` counts presses so Today still works when the view is already on today.
- Days outside 1970 to 2100 are disabled, and `setDate` ignores them too (`isSupportedDate` from `src/app`).
- The grid is one Tab stop and always six weeks, so the card keeps its height between months.
- The date range feature reads view state only through `src/app` exports, never the view store.

_Drafted by /sync from the introducing change, worth a quick human pass._
