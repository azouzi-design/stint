# Week grid

The week view: seven day columns on a 24 hour grid, 88 px per hour. Spec: [0006](../../../docs/specs/0006-week-time-grid/index.md).

## Files

- `WeekGrid.tsx`: the grid frame (sticky header, hour gutter, scroll area). Stays mounted across week changes so the scroll position is kept (AC-8).
- `DayColumn.tsx`: one day, wrapped in `React.memo`. It gets plain values for its own column only, so a minute tick renders only the now line, the gutter label and the live Stint column (AC-13).
- `NowLine.tsx`: the now line and the gutter time label.
- `layout.ts`: pure cascade layout (`layoutDay`), AC-5 and AC-6.
- `navigation.ts`: pure keyboard targets (`nextFocus`), AC-10.
- `labels.ts`: pure day, hour and accessible name labels (AC-7, AC-12).
- The item map (`calendarItemView`, `tintOf`, `itemAccessibleName`) lives in `src/lib/calendar-item.ts`, shared with the month view (AC-4). So do `rowFacts` (the chips, time and done look of a compact row) and `stintFacts`, the one source of a Stint's look and labels (spec [0011](../../../docs/specs/0011-stint-block-stint-popup/index.md)).
- `scroll.ts`: pure `initialScrollTop` (AC-8).
- Sizes and the minute to pixel maps live in `src/lib/time-grid.ts`. The item look and `ItemIcon` live in `src/ui/calendar-item/`.

## Rules

- Selection and focus identity is `(date, id)`, not `id`: a process shows on several days with the same id.
- The grid is one Tab stop (roving `tabIndex`); `←` and `→` in the grid must never also step the week through the app wide shortcut.
- Time comes from `useMinuteNow()` (`src/app/clock-context.ts`); the live Stint column uses `useNowFor`, which also reads again when the clock changes or time runs out; stories mount `NowProvider` with a fixed `STORY_NOW`.
- `onEmptyClick(request)` opens the create menu (`src/features/create-menu/`), and a new item comes back as the `reveal` prop (types in `src/lib/create-request.ts`). `onOpenItem(date, id, getAnchor)` opens the item popup (`src/features/item-popup/`); the getter comes from `anchorFor`.
- Compact rows are `CalendarRow` with `RowCheckbox` and `RowTrailing` (`src/ui/calendar-item/`), here and in the month view. The grid checkbox is pointer only and moves no focus; keyboard users check off in the popup (spec [0012](../../../docs/specs/0012-tasks-routines-processes-reminders/index.md)).
- Drag and resize (spec [0015](../../../docs/specs/0015-move-resize-grid/index.md)): the pointer math is pure in `src/lib/drag.ts`, driven by `use-drag-controller.ts`; `src/ui/drag/` draws the preview and `applyDrop` writes the result. Keyboard moves are pure in `keyboard-move.ts`. The right click menu wraps the grid from `src/features/item-menu/`. A drag must not re-render the other columns (`drag-render.browser.test.tsx`).
- Pure files get `*.test.ts`; the grid gets stories with play functions (`WeekGrid.stories.tsx`).

_Drafted by /sync from the introducing change, worth a quick human pass._
