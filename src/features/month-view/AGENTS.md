# Month view

The month view: rows of seven day cards (Monday to Sunday), the items that fit in each, `+N items` for the rest, and a day popover. Spec: [0007](../../../docs/specs/0007-month-view/index.md).

## Files

- `MonthGrid.tsx`: the grid frame. It measures its height once, works out the slots for every card, and holds the selection and the open popover. Focus follows the view's date.
- `DayCard.tsx`: one day, wrapped in `React.memo`. It gets plain values and stable callbacks, so a one day focus move renders only two cards (AC-11). Its popover is a `PopupShell`.
- `DayPopover.tsx`: the full list of a day with start times; `ItemRow.tsx`: one item button.
- `capacity.ts`: pure `cardSlots`, `cardHeightOf`, `fitDay` (AC-4).
- `navigation.ts`: pure keyboard targets (`nextDay`, `isDayKey`), AC-7.
- `labels.ts`: pure day cell and `+N items` names (AC-9).
- `geometry.ts`: sizes in design pixels; a unit test keeps them equal to the `--month-*` tokens in `src/index.css`.
- The month weeks come from `monthGridWeeks` in `src/lib/dates.ts`; the item map from `src/lib/calendar-item.ts`; `ItemIcon` from `src/ui/calendar-item/`.

## Rules

- The focused day is the view's date. Arrow keys inside the same visible range replace the history entry instead of pushing one (AC-8, `src/app/view/url-sync.ts`).
- The grid is one Tab stop; items and `+N items` are `tabIndex={-1}`. Keyboard users reach items through the day popover.
- Clicks on a greyed day (other month) never change the view's date or month.
- The time for an empty click is read with `useReadNow()`, never subscribed to, so a minute tick renders nothing (AC-11).
- `onEmptyClick(request)` opens the create menu (`src/features/create-menu/`), and a new item comes back as the `reveal` prop (types in `src/lib/create-request.ts`). `onOpenItem(date, id, getAnchor)` opens the item popup (`src/features/item-popup/`); the getter comes from `anchorFor`, and a pick from the day popover closes it and anchors to the card.
- A popover that stops applying is forgotten during render. Do not rely on `onOpenChange` for that: a real click can change the date before Radix reports the outside press, and a closed popover reports nothing. Scripted story clicks do not show this timing.
- Rows drag to another day card (spec [0015](../../../docs/specs/0015-move-resize-grid/index.md)): the pointer math is `src/lib/drag.ts`, `src/ui/drag/` draws the preview and `applyDrop` writes the result. The right click menu wraps the grid from `src/features/item-menu/`.
- Pure files get `*.test.ts`; the grid gets stories with play functions (`MonthGrid.stories.tsx`).

_Drafted by /sync from the introducing change, worth a quick human pass._
