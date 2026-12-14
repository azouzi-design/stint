# 0007. Month view

**Date**: 2026-12-13
**Status**: Accepted
**Amends**: [0005](../0005-app-shell-bottom-bar/index.md) AC-6: a date change that keeps the visible range writes a history replace, not a push (AC-8 below).

## Summary

This spec is the month view: one white card per day, rows of seven from Monday, filling the calendar card like Figma, with days from the next and previous month greyed. Each card shows as many of the day's items as fit, and a `+N items` button for the rest that opens a popover listing the whole day with times. Keyboard users move day by day from a single Tab stop, and the focused day quietly becomes the view's date, so `W` opens that week. It reuses the week grid's item look and seams, and moves the few helpers both views need into shared folders.

## Requirements

**User stories**:
- As a planner, I want my whole month on one screen, so that I see which days are full and which are free.
- As a planner with a busy day, I want to see how many items I cannot see and open the full list in place, so that I never leave the month to check one day.
- As someone planning across a month edge, I want the first and last week shown whole, with the other month's days greyed, so that a week never looks half empty.
- As a keyboard user, I want to move day by day with the arrows from one Tab stop and open a day with Enter, so that a month is as quick to read as by mouse.
- As the builder of features 12, 13, 14 and 20, I want the same `onOpenItem` and `onEmptyClick` seams as the week grid and shared month grid dates, so that each later feature only fills in its own part.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: In month view at 1440 × 880 the grid fills the calendar card like Figma `Monthly View` (`2615:14106`): rows of seven day cards, Monday to Sunday, with an 8 px gap between cards and no weekday header. The rows cover the Monday on or before the 1st to the Sunday on or after the last day, so a month has 4, 5 or 6 rows, only as many as it needs. Rows share the card height equally; when a row would be shorter than the minimum card height (86 design px: the 40 header, two 20 px slots 2 apart, 4 at the bottom), every row keeps the minimum and the grid scrolls vertically inside the calendar card. From 768 px wide up nothing scrolls sideways, with or without a side panel open. The range label stays `December 2026` (spec 0005). Week view looks and behaves as before, apart from the history rule in AC-8.
- **AC-2**: Each card shows its day number at the top left (Figma: a 40 tall header, the number at 16, 12). Today's number sits in the inverse chip (Figma `2617:1519`), and at midnight the chip moves to the new day without a reload. Cards of the shown month are white. Cards of the previous or next month use Figma's greyed fill and a grey number, and their items and their `+N items` show in the same rows but faded; faded titles still meet 4.5:1 contrast (the story a11y check passes). A faded item still shows the selected state when selected.
- **AC-3**: A card lists every item `useItemsInRange` returns for its day (routine copies and shown processes included), in day order (`compareDayItems`). Every type is one 20 px `CalendarRow`, notes, events and Stints too: the type icon, the title on one line cut with an ellipsis, and the project tint, or `muted` with no project or a deleted one; an empty title shows `untitled` in `foreground-tertiary` (spec 0006 AC-4). No time and no note body show in a card. Rows sit 3 px in from each side of the card and 2 px apart (Figma `Calendar Items by type, monthly` `2617:1467`). Titles truncate at every width.
- **AC-4**: A card has `slots = max(2, floor((cardHeight − 44 + 2) / 22))` rows of room, `cardHeight` in design px. A day with `count ≤ slots` items shows them all. A longer day shows its first `slots − 1` items and, in the last slot, a `+N items` button where `N = count − (slots − 1)` (so `N` is always 2 or more). Slots are worked out again whenever the card height changes (window size, side panel, a 5 or 6 row month). At 1440 × 880 in a 5 row month a card has 5 slots, so a day with 9 items shows 4 rows and `+5 items`, as in Figma.
- **AC-5**: Clicking `+N items` (on any card, greyed ones included) or pressing `Enter` or `Space` on a focused day opens the day popover: a `PopupShell` (non modal) anchored to the day card, titled with the full date (`Tuesday 15 December`) and the `calendar-1` icon. It lists every item of the day in day order, each row showing its start time (`08:30`, `formatMinutes(startMin)`) before the `CalendarRow`; a day with no items says `Nothing on this day`. On open, focus moves to the first row (the close button when empty); `↑` and `↓` move between rows; `←` and `→` do nothing inside it and are not prevented, and no key pressed inside it moves the grid. `Escape`, an outside click and the close button close it, and focus returns to the day card. Clicking `+N items` of the open day again closes it (a toggle, no flicker); a click anywhere else outside closes it and then acts as normal (an item in another card selects that item). While it is open, app letter shortcuts do not fire. Any change of month, a change of the view's date to another day, a view switch, or browser back and forward closes it. A list taller than the popover's maximum height scrolls inside it.
- **AC-6**: Clicking an item, in a card or in the popover, selects it (visible selected state, `aria-current="true"`), focuses it, and calls `onOpenItem(date, id)` once; when its day is in the shown month it also becomes the focused day (the view's date). The popover stays open, so you can go through a busy day item by item. Empty space is any click on a card whose target has no button ancestor (the card padding, the gaps between rows, the day number). Clicking empty space in a card of the shown month clears the selection, makes that day the focused day and calls `onEmptyClick(date, minute)` with the current time of day rounded down to 15 minutes. The day number is not a control. On a greyed card, a click on empty space does nothing, and its items and `+N items` still respond (select, seam, popover) without changing the view's date, so the month never switches from a click. `Escape` with an item selected and no overlay open clears the selection and does not also close the side panel. Changing month clears the selection. Both seams do nothing until features 13 and 14.
- **AC-7**: The grid is one Tab stop: the card of the view's date (always in the shown month). `←` and `→` move one day, `↑` and `↓` one week, `Home` and `End` to the Monday and Sunday of the focused week, `Page Up` and `Page Down` to the same day of the previous or next month (clamped to the month's end, as `stepDate` does). Each move makes the target the view's date. A target outside the shown month switches to its month and focuses it (`→` on 31 December shows January with the 1st focused). A held key (auto repeat) moves inside the month and at a month edge does nothing (still prevented). These keys held with Meta, Control or Alt are left alone for the browser. While focus is in the grid, `←` and `→` never also step the month through the app wide binding, and letter shortcuts (`W` `M` `T` `C` `K` `S` `P`) still work. After any month change while focus was in the grid (arrows, `Page Up`, `Page Down`, `T`), focus moves to the new focused day instead of dropping to the page. Items and `+N items` inside cards are not Tab stops (`tabIndex={-1}`); keyboard users reach items through the day popover. When a clicked item or `+N items` has focus, `Enter` and `Space` act as a click on that button (no day popover), arrows move days starting from the view's date, and `Escape` clears the selection.
- **AC-8**: A change of the view's date where the view is unchanged and `visibleRange(view, date)` is unchanged (for example moving between days of the shown month, or `T` while today's week or month is already shown) writes a history replace, not a push, so arrow keys never fill the Back button. A change of view (even with the same date, `W` then `M`) or of the visible range still pushes one entry, and Back returns to the previous view and range as spec 0005 AC-6 says. A change that writes the same URL still writes nothing.
- **AC-9**: The grid is a `grid` labelled `December 2026` (the range label), with one `row` per week and one `gridcell` per day. A day's name joins the full date, `today` when it is, and its item count (greyed days included): `Tuesday 15 December, today, 9 items`, `Monday 30 November, 1 item`, `Saturday 19 December, no items`. Today's cell has `aria-current="date"`; no cell uses `aria-selected`. Each cell has `aria-haspopup="dialog"` and `aria-expanded` set while its popover is open. Items are buttons named exactly as in spec 0006 AC-12 (`Event, Kickoff call, 08:30 to 09:00, Product`). `+N items` is named `Show all 9 items on Tuesday 15 December`. The day popover is a dialog named by its title. The focused day shows the focus glow, and every month story passes the Storybook a11y check.
- **AC-10**: The week grid and the month view share one item mapping and one set of labels: `calendarItemView`, `tintOf`, `itemAccessibleName` and the item icon move out of `src/features/week-grid/` into shared folders, and every week grid unit test and story passes unchanged.
- **AC-11**: A minute tick renders nothing in month view. Moving focus by one day inside the shown month renders only the grid root and the two cards whose focus changed, measured with React's `Profiler` in a test. (A data change, or a new slot count after a resize, may render every card; that is accepted.)
- **AC-12**: Stories cover the month on fixture scenarios with the fixed `STORY_NOW`: `fullMonth` at 1440 × 880, a 6 row month (August 2026), a 4 row month (February 2027), `emptyWeek`, `noProjects`, `runningStint`, a short window where rows hit the minimum and the grid scrolls, 768 px wide with the Plan panel open, the popover open on the busy day, and the popover on an empty day. Play functions check AC-4 (slots and `N`), AC-5, AC-6 and AC-7. Month stories mount the real keyboard registry listener and `NowProvider` with `STORY_NOW`.

## Decision

**Chosen option**: Option 1: a CSS grid of memoized day cards that share one measured slot count, with day by day roving focus and the day popover built on `PopupShell`.

The month view lives in `src/features/month-view/`; the grid dates come from a pure `monthGridWeeks` in `src/lib/dates.ts` (feature 12's mini calendar reuses it); every card gets the same slot count from one `ResizeObserver`; items reuse `CalendarRow` from `src/ui/calendar-item/`.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the Radix popover under `PopupShell`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (small decisions settled here, each with the runner up):
- **Design source is Figma** file `XdMqWjEsKmr3gcvzPFwuHX`: `Monthly View` (`2615:14106`, empty cards, greyed outside days, today chip) and `Calendar Items by type, monthly` (`2617:1467`, rows and `+5 items`). Read the greyed fill, the number colors and the `+N items` text style with the Figma MCP at build time; where Figma and this spec disagree on a value, Figma wins; on behavior, this spec wins. The repeat chip Figma draws on a routine row (`2617:1645`) is feature 16's.
- **Design units, rendered in rem**, as the week grid does. New tokens `--month-gap` (8), `--month-card-header` (40), `--month-card-min` (86) go into `src/index.css` and `design.md`; the constants in `src/features/month-view/geometry.ts` are checked against the CSS by a unit test. The measured card height in px converts to design px with `px × 14 / rootFontSize`. Runner up: px (breaks the 14 px root rule).
- **One slot count for every card.** All rows share one height, so the grid observes its scroll area once with a `ResizeObserver`, takes the entry's `contentRect.height` (the scroll area has no padding), converts it to design px, works out the row height as `max(min, (height − (rows − 1) × gap) / rows)`, and passes the same `slots` number to every card. State is set only when the whole number of slots changes, never on each raw height, so a resize does not loop or render needlessly. The px to design px conversion is one pure function, tested at a root size other than 14. Runner up: one observer per card (42 observers for one number).
- **Rows are a CSS grid** of `repeat(rows, minmax(var(--month-card-min), 1fr))` inside a scroll area with a definite height (`h-full min-h-0` down from the calendar card, or the `fr` rows collapse to the minimum), seven columns of `minmax(0, 1fr)`, so text truncates instead of widening a column.
- **Empty days share one frozen empty array**, so a memoized card does not render again because of a new `[]`.
- **The grid's range is wider than the view's range.** `visibleRange('month')` stays the 1st to the last day (the range label and the Stats panel mean the month). The grid reads `monthGridWeeks(from)`, a pure function returning the weeks Monday to Sunday that cover the month, and calls `useItemsInRange(firstDay, lastDay)` over that wider span for the faded days. It lives in `src/lib/dates.ts` because feature 12's mini calendar draws the same weeks. Week start stays Monday; feature 24's setting will pass a start day. Runner up: widen `visibleRange` (would break the range label and the month's Stats).
- **Shared item helpers move out of the week grid** (the import rule forbids a feature reading another's internals). `calendarItemView`, `tintOf`, `ItemIconKey`, `itemAccessibleName` and `LiveState` go to `src/lib/calendar-item.ts` (pure, type imports from `@/data` only); `dayFullLabel` goes to `src/lib/dates.ts`; the `ItemIcon` component goes to `src/ui/calendar-item/ItemIcon.tsx` and takes an `ItemIconKey`. The week grid imports them from there. Runner up: export them from the week grid's `index.ts` (ties the month view to the week grid's insides).
- **`DayCard` is `React.memo`.** It gets its date, its items array, `slots`, `inMonth`, `isToday`, `isFocused`, the selected id when the selection is on that day (else `null`), the project lookup and stable callbacks. A focus move changes `isFocused` on two cards only (AC-11).
- **Fitting a day is pure**: `cardSlots(cardHeight)` and `fitDay(count, slots) → { shown, more }` in `capacity.ts`, unit tested at the edges (`count` equal to `slots`, one more, `slots` at the minimum of 2).
- **The focused day is the view's date.** `focusDay(date)` calls `setDate(date)` and is only ever called with a date in the shown month or from a keyboard move (which may switch month); clicks on greyed cards never call it. The history replace comes from AC-8, not from a special call. The grid keeps no focus state of its own beyond a `hadFocus` ref set by focus and blur handlers on the grid, as `WeekGrid` does. A layout effect keyed on `useDate()` runs after the new month's cards mount and, when `hadFocus` is set, focuses the cell for `useDate()`. Runner up: local focus state (then `W` opens the wrong week).
- **History rule** (AC-8): in `startUrlSync`, `moved` becomes `prev.view !== next.view || !sameRange(visibleRange(prev.view, prev.date), visibleRange(next.view, next.date))`; a date change inside the same range writes `adapter.replace`; the existing `sameViewState` skip stays. Unit tests cover a day move (replace), a month step (push) and `W` then `M` on the same date (push). This is the amendment to spec 0005 AC-6.
- **Keys are handled on the grid element**, as in the week grid, and only for events whose target is inside the grid's own DOM (`currentTarget.contains(target)`), because React passes key events from the portalled popover up the component tree. Its `onKeyDown` handles `←` `→` `↑` `↓` `Home` `End` `Page Up` `Page Down`, and `Escape` (only with an item selected), from the cell or from a focused item; `Enter` and `Space` open the day popover only when the target is the `gridcell` itself (on a button they stay native). Handled keys call `preventDefault()`, and the registry already skips prevented events, so `view.previous` and `view.next` never also fire. The target comes from a pure `nextDay(date, key, shownMonth, repeat)` that returns a date or `undefined` (a held key at a month edge). Modified keys are neither handled nor prevented.
- **The current time for an empty click is read, not subscribed to.** `NowProvider` adds a second context with a stable `() => Date` that reads its latest value from a ref (updated in an effect, never during render) or the fixed story date; `useReadNow()` returns it. The grid calls it inside the click handler, so the month never renders on a tick (AC-11). Runner up: `useMinuteNow()` at the grid root (renders the whole grid every minute).
- **The day popover is rendered by its card.** `PopupShell` wraps its `anchor` node, so the card's own cell must be the anchor: `DayCard` takes an `open` prop (true on at most one card) and renders `PopupShell` with its cell as `anchor`; `DayPopover` is only the content (the list of rows with times, or the empty message). The cell has `tabIndex` 0 or -1, so focus returns to it on close. `PopupShell` gains an optional `initialFocus` prop (a ref or selector) because its `FIELD_SELECTOR` matches fields, not buttons; the day popover passes its first row. `width="sm"`, `side="right"`, `align="start"`, a list area of `max-height: min(480 design px, 70vh)` that scrolls. Rows are buttons in a list with their own roving `↑` `↓`. `onPointerDownOutside` ignores pointer downs inside the anchor card, so `+N items` toggles instead of closing and reopening. While open it pushes a new `day-list` scope (added to `ScopeId`, no bindings of its own), which blocks app letter shortcuts as other overlays do. The open day is grid state `DateKey | null`; it closes when `useVisibleRange()`, `useNavigationCount()` or `useDate()` changes to another day than the open one. Runner up: Radix popover without `PopupShell` (a second popup look to keep in step).
- **Selection is local grid state** `{ date, id } | null`, shared by the cards and the popover, cleared when the month changes, as in the week grid.
- **Faded items on greyed days** use the card's greyed fill, a `foreground-tertiary` number, and `opacity-60` on the rows; if the a11y check fails, raise the opacity to the lowest value that passes and note it in `design.md`.
- **The live Stint** shows as a row like any item, with no growing; its accessible name reads `running` or `paused` from `useStint()`.
- **`App`** renders `MonthGrid` in the calendar slot for month view; `CalendarPlaceholder` is deleted if nothing else uses it.

## Feature design

**Layout** (from Figma `Monthly View` `2615:14106` and `2617:1467`):

```
┌ calendar card (main) ─────────────────────────────────────────────┐
│ ┌ scroll area (overflow-y auto, only below the minimum row) ─────┐ │
│ │ ┌ 30 ┐ ┌ 1 ──┐ ┌ 2 ──┐ ┌ 3 ──┐ ┌ 4 ──┐ ┌ 5 ──┐ ┌ 6 ──┐  row 1   │ │
│ │ │grey│ │     │ │     │ │     │ │     │ │     │ │     │          │ │
│ │ └────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘  8 gap   │ │
│ │ ┌ 14 ┐ ┌[15]─┐                                                  │ │
│ │ │row │ │row  │  header 40: number at 16, 12 (today: chip)       │ │
│ │ │    │ │row  │  rows 20 tall, 2 apart, 3 in from each side      │ │
│ │ │    │ │+5 items                                                │ │
│ │ └────┘ └─────┘ …                                                │ │
│ └────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
```

**Data model sketch** (no stored data; pure results and local state):

| Owner | Field | Type | Rules |
|---|---|---|---|
| `monthGridWeeks` result | weeks | `readonly (readonly DateKey[])[]` | 4 to 6 weeks of 7 dates, Monday first; the first week holds the 1st, the last holds the last day |
| `fitDay` result | `shown`, `more` | `number`, `number` | `more === 0` or `more ≥ 2`; `shown + more === count`; `shown + (more > 0 ? 1 : 0) ≤ slots` |
| Grid local state | `selected` | `{ date: DateKey; id: string } \| null` | cleared when the month changes |
| Grid local state | `popoverDay` | `DateKey \| null` | one popover at a time; cleared when the range or navigation count changes |
| `ScopeId` | new member | `'day-list'` | pushed while the popover is open |

**State transitions**: none stored. Selection: none → selected (item click) → none (empty click, `Escape`, month change). Popover: closed → open (`+N items`, `Enter`, `Space`) → closed (`Escape`, outside click, close button, month change, back or forward).

**Interface surface** (no network API; the components, hooks and pure functions the build adds or moves):

| Name | Kind | Key inputs | Key outputs | Notes |
|---|---|---|---|---|
| `MonthGrid` | component (`src/features/month-view/`) | `onOpenItem?(date, id)`, `onEmptyClick?(date, minute)` | the month view | `App` passes it as the `calendar` slot when `view === 'month'` |
| `DayCard` | memo component | date, items, `slots`, `inMonth`, `isToday`, `isFocused`, `open`, selected id, projects, callbacks | one card, and its `PopupShell` when `open` | AC-2 to AC-6 |
| `DayPopover` | component (content only) | date, items, projects, selected, callbacks | the day list | AC-5 |
| `PopupShell` | changed (`src/ui/PopupShell.tsx`) | new optional `initialFocus` | focus on open | AC-5; existing callers unchanged |
| `monthGridWeeks` | pure (`src/lib/dates.ts`) | the month's first `DateKey` | weeks of dates | AC-1; shared with feature 12 |
| `dayFullLabel` | pure (moved to `src/lib/dates.ts`) | `DateKey` | `Tuesday 15 December` | used by both grids |
| `cardSlots`, `fitDay` | pure (`capacity.ts`) | card height in design px; count and slots | slots; `{ shown, more }` | AC-4 |
| `nextDay` | pure (`navigation.ts`) | focused date, key, shown month, `repeat` | target `DateKey` or `undefined` | AC-7 |
| `dayCellLabel`, `moreLabel` | pure (`labels.ts`) | date, today, count | `Tuesday 15 December, today, 9 items`; `Show all 9 items on Tuesday 15 December` | AC-9 |
| `calendarItemView`, `tintOf`, `itemAccessibleName`, `ItemIconKey`, `LiveState` | pure (moved to `src/lib/calendar-item.ts`) | item, projects or project name, live state | display props, names | AC-10 |
| `ItemIcon` | component (moved to `src/ui/calendar-item/`) | `ItemIconKey` | a 14 px icon | AC-10 |
| `useReadNow` | hook (`src/app/clock-context.ts`, exported from `@/app`) | none | stable `() => Date` | AC-6, AC-11 |
| `startUrlSync` | changed (`src/app/view/url-sync.ts`) | store changes | push or replace | AC-8 |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Render rows | the weeks and their dates | `monthGridWeeks(useVisibleRange().from)` |
| In month or greyed | `inMonth` per card | `monthKeyOf(date) === monthKeyOf(useVisibleRange().from)` |
| Render items | each day's items | `useItemsInRange(firstGridDay, lastGridDay)` (spec 0004), already in day order |
| Today chip | today | `useToday()` (moves at midnight) |
| Slots and `+N` | `slots`, `shown`, `N` | one `ResizeObserver` on the scroll area → `contentRect.height` → design px (`px × 14 / rootFontSize`) → row height → `cardSlots` → `fitDay(items.length, slots)` |
| Empty day | items | one shared frozen empty array when the map has no list |
| Row look | icon, title, tint | `calendarItemView(item, projects)` with `useProjects()` |
| Popover times | `08:30` | `formatMinutes(item.startMin)`; every day item has a time (spec 0006 AC-9) |
| Popover title | `Tuesday 15 December` | `dayFullLabel(date)` |
| Focused day | the Tab stop and keyboard origin | `useDate()` (view store date) |
| Keyboard move | target date | `nextDay(useDate(), key, shownMonth, event.repeat)` → `setDate` |
| Empty click minute | minute | `snapDown(minutesOfDay(readNow()), 15)` with `useReadNow()` |
| Accessible names | grid, day, item, `+N` | `useRangeLabel()`; `dayCellLabel(date, today, count)`; `itemAccessibleName(item, projectName, liveState)` with `useStint()` for the live state; `moreLabel(date, count)` |
| History write | push or replace | `visibleRange(prev.view, prev.date)` vs `visibleRange(next.view, next.date)` in `startUrlSync` |
| Popover close on navigation | trigger | change of `useVisibleRange()`, `useNavigationCount()`, or `useDate()` to another day than the open one |
| Grid had focus | `hadFocus` | a ref set by focus and blur handlers on the grid |

**Key invariants**:
- The grid always starts on a Monday, ends on a Sunday, and holds every day of the shown month.
- Every card in the grid has the same `slots`; `slots ≥ 2`.
- A card never shows more rows than `slots`; `+N items` never reads `+0` or `+1`.
- Only one element in the grid has `tabIndex={0}`: the card of `useDate()`, which is always in the shown month; no click ever sets the view's date to a greyed day.
- At most one card has `open` true.
- Every helper above is pure and never mutates its input.

**Security model**: none new. Client only, mock data, nothing persists. Titles render as text, never as HTML.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path: `fullMonth` at 1440 × 880 next to Figma `2617:1467` by eye: 5 rows, 8 gap, today chip, greyed edges with faded items, the busy day showing 4 rows and `+5 items`, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**
- Fitting: `fitDay` and `cardSlots` unit tests (count equal to slots, one more, slots at 2, heights 86, 126.7 and 153.6), and a play function reading every card's row count in the 6 row month, verifies **AC-4**
- Popover: `+N items` opens the list with times and focus on the first row, `↓` moves, `←` inside it does not move the grid, an item click fires the seam and keeps it open, clicking `+N items` again closes it without flicker, `Escape` closes it (and does not also clear the selection) with focus on the day card, `W` does nothing while open, `T` to another day closes it, verifies **AC-5**, **AC-6**
- Greyed days: clicking a greyed item selects it and fires the seam while the month stays put; `Enter` on a focused item opens the item, not the day, verifies **AC-6**, **AC-7**
- Keyboard: one Tab stop on the view's date, `→` on 31 December lands on 1 January in January, a held `→` stops at the month edge, `Page Down` from 31 January lands on 28 February, `Alt+←` is not prevented, `T` from another month keeps focus in the grid, verifies **AC-7**
- History: twenty arrow presses then Back returns to the previous month, not the previous day; `→` past month end then Back returns to the old month, verifies **AC-8**
- Shared parts: the week grid's tests and stories pass unchanged after the move, verifies **AC-10**
- Renders: a fake clock tick renders no month component; a `→` renders the root and two cards, verifies **AC-11**
- Accessibility: names as in AC-9, the a11y check passes on every month story (faded items included), verifies **AC-2**, **AC-9**, **AC-12**

**Files** (target layout):

| Path | Holds |
|---|---|
| `src/lib/dates.ts` (+ test) | `monthGridWeeks`, `dayFullLabel` (moved) |
| `src/lib/calendar-item.ts` (+ test) | `calendarItemView`, `tintOf`, `itemAccessibleName`, `ItemIconKey`, `LiveState` (moved from the week grid) |
| `src/ui/calendar-item/ItemIcon.tsx` | the item icon (moved from `DayColumn.tsx`) |
| `src/ui/PopupShell.tsx` (+ story) | the optional `initialFocus` prop |
| `src/app/clock.tsx`, `clock-context.ts`, `index.ts` | `useReadNow` |
| `src/app/view/url-sync.ts` (+ test) | the replace rule (AC-8) |
| `src/app/shortcuts/bindings.ts` | `'day-list'` in `ScopeId` |
| `src/app/App.tsx` | `MonthGrid` in the calendar slot for month view |
| `src/features/month-view/MonthGrid.tsx` | scroll area, rows, measuring, keyboard, selection, popover state |
| `src/features/month-view/DayCard.tsx` | one day card |
| `src/features/month-view/DayPopover.tsx` | the day list |
| `src/features/month-view/capacity.ts`, `navigation.ts`, `labels.ts`, `geometry.ts` (+ tests) | the pure helpers and constants |
| `src/features/month-view/MonthGrid.stories.tsx` | AC-12 stories and play functions |
| `src/features/month-view/AGENTS.md` | left to `/sync` |
| `src/index.css`, `design.md` | month tokens and a `## Month view` section |

## Build plan

Facade: everything runs on fixtures (the `fullMonth` scenario already has a busy day for `+N items`). Shared moves go first so the week grid is proven unchanged before the month view uses them; then the frame, the items, the interaction and the popover. Each milestone leaves the app working.

1. **Shared parts, clock reader and history rule.** Move `calendarItemView`, `tintOf`, `itemAccessibleName`, `ItemIconKey`, `LiveState` to `src/lib/calendar-item.ts`, `dayFullLabel` to `src/lib/dates.ts`, `ItemIcon` to `src/ui/calendar-item/`, and point the week grid at them; add `useReadNow`; change `startUrlSync` to replace when the visible range is the same, with unit tests. Satisfies **AC-8**, **AC-10**
2. **Grid frame.** `monthGridWeeks` with unit tests (months of 4, 5 and 6 rows, a year edge); tokens and `geometry.ts`; `MonthGrid` with the rows, the 8 gap, the minimum row and vertical scroll; `DayCard` with the number, the today chip and the greyed look; wire it into `App`. Satisfies **AC-1**, **AC-2**
3. **Items and fitting.** `cardSlots` and `fitDay` with unit tests; the `ResizeObserver`; rows from `calendarItemView` and `CalendarRow`; `+N items`; faded rows on greyed cards. Satisfies **AC-2**, **AC-3**, **AC-4**
4. **Selection, seams and keyboard.** Item and empty clicks with the two seams, the greyed card rule, `Escape`; roving focus on the view's date with `nextDay` and its unit tests, month crossing, focus after a month change; grid, row, cell and button names; memoized cards and the render count test. Satisfies **AC-6**, **AC-7**, **AC-9**, **AC-11**
5. **Day popover.** `initialFocus` on `PopupShell`; `DayCard` rendering `PopupShell` when `open`, `DayPopover` content with times, the empty message, row roving, the `+N` toggle, the `day-list` scope and closing on navigation. Satisfies **AC-5**
6. **Stories and docs.** The AC-12 stories with play functions; the `## Month view` section in `design.md`. Satisfies **AC-12**

## Consequences

**Positive**:
- Busy days stay readable at any window size: cards show what fits, and `+N items` says exactly how much is hidden.
- The first and last week read whole, so planning across a month edge needs no month switch.
- The week grid and the month view share one item mapping and one set of names, so features 15 and 16 change items in one place.
- Back and forward now step through views and ranges, not through every day you moved past.

**Negative / tradeoffs**:
- How many items a card shows changes with the window height, so the same day can show 4 rows on one screen and 2 on another.
- Keyboard users reach items in two steps (the day, then the popover); a mouse reaches them in one.
- Titles in narrow cards (about 55 px at 768 px with a panel open) are only a few letters; the popover and accessible names carry the full text.
- Spec 0005 AC-6 changes after it was accepted: `T` inside the shown week or month no longer adds a history entry.
- The grid reads up to 12 days outside the month, so a busy edge week costs a little more work per render.

**Neutral**:
- The week grid's files lose four helpers and one component to shared folders; its behavior does not change.
- `NowProvider` gains a second context.

## Follow-up

- [ ] Feature 12 (view switcher): switching view with `W` or `M` while focus is in a grid drops focus to the page, since the old grid unmounts; decide where focus lands (likely the new grid's Tab stop). `monthGridWeeks` is ready for the mini calendar.
- [ ] Feature 13 (create menu): a keyboard way to create on a day that already has items (Enter always opens the popover here).
- [ ] Feature 14 (item popup): opening an item from the day popover keeps the popover open, so the item popup must sit beside it without closing it.
- [ ] Features 15 and 16: the meta and repeat chips Figma shows on month rows (`2617:1645`) land on `CalendarRow`, and must fit a 20 px row in a 190 px card.
- [ ] Feature 20 (move and resize): dropping on a month card keeps the item's time and changes its day; greyed cards are valid targets or not, to decide there.
- [ ] Feature 24 (settings): a Sunday week start passes a start day to `monthGridWeeks` and `nextDay`.
- [x] Spec 0005: add an `Amended by` line pointing to this spec for AC-6.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
