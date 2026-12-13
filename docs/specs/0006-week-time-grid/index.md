# 0006. Week time grid

**Date**: 2026-12-13
**Status**: In Progress

## Summary

This spec is the week view: seven day columns with the 24 hours running down the side, today's date chip, a live now line, and every item placed at its time. Events and Stints are blocks as tall as their length; tasks, routines, processes, reminders and notes are short rows. When items overlap, the later one sits on top shifted a little to the right, and no item ever covers another item's title line, so every title stays readable. It also makes a time required for every item on a day (a small change to spec 0004), builds the base item look that the month view and later features reuse, and gives keyboard users one Tab stop with arrow keys inside.

## Requirements

**User stories**:
- As a planner, I want my week laid out on hours, so that I see at a glance when things happen and where I have room.
- As a planner with a busy day, I want overlapping items to stay readable, so that nothing hides behind something else.
- As someone working right now, I want to see the current time on the grid and land on it when I open the app, so that I never hunt for "now".
- As a keyboard user, I want to move through the week's items with arrow keys from a single Tab stop, so that 60 items never mean 60 Tab presses.
- As the builder of features 13 to 20, I want shared item parts, pure layout and geometry helpers, and seams for opening an item and clicking an empty slot, so that each later feature only fills in its own part.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: In week view at 1440 × 880 the grid fills the calendar card like Figma `Weekly View` (`2614:13653`): a 60 wide hour gutter, a 48 tall day header that stays put while the hours scroll, seven equal day columns Monday to Sunday from the view store's visible range, a hairline at every hour, 88 px per hour, and all 24 hours (00:00 to 24:00) in one scroll area inside the card. Hour labels (`00:00` to `23:00`, 24 hour, `formatMinutes`) sit centered on their line and are never clipped; the 24:00 line is a hairline with no label. From 768 px wide up nothing scrolls sideways, with or without a side panel open (the side panel is 360 wide, spec 0005). Month view still shows its placeholder.
- **AC-2**: Each day header reads `Mon 12` (weekday short name and day of month, English). Today's header shows the inverse chip from Figma (`day-selected` `2614:13661`). At midnight the chip moves to the new day without a reload.
- **AC-3**: Every item on a visible day renders at its time. Events and Stints are blocks: top at `startMin`, height equal to their length at 88 px per hour, at least 20 tall. A finished Stint ends at `endMin`; a running or paused Stint ends at `liveEndMin(item, clock, now)` and grows every minute. Tasks, routines, processes and reminders are 20 tall rows at their `startMin`. Notes are 40 tall rows (title line, then the body as plain text on one line, cut with an ellipsis). A process shows on every day `useItemsInRange` returns it for, and routine copies show like any row.
- **AC-4**: Every item has the base look: the type icon (Stint mark for Stints, `calendar-1` events, `square-placeholder` open tasks and routines, `square-check` done tasks and routines, `loader` processes under 100%, `circle-check` processes at 100%, `text-edit` notes, `bell-2` reminders), the title on one line cut with an ellipsis, and a fill from the item's project tint (`bg-project-<color>-tint`), or `muted` when it has no project or its project is deleted. An empty event title or a null Stint title shows `untitled` in `foreground-tertiary`. Sizes and spacing follow Figma `Calendar Items by type` (`2617:670`): rows 20 tall with a 14 icon at 4 and text at 22; blocks with 4 padding and the title line at the top.
- **AC-5**: Overlapping items cascade. Items are placed and drawn in one order: by `startMin`, then longest drawn height first, then the day order from `compareDayItems`. An item placed later is drawn on top (z order is placement order, even when a push leaves it lower on screen), so a later start is on top and, for the same start, the shorter item is on top. Each item is shifted right by 16 px per overlap level, keeping the column's right edge, up to the lower of 3 levels or a quarter of the column width.
- **AC-6**: No item ever covers another item's title line (the top 20 px of a block, the whole of a row or note). An item that would cover one moves down to 4 px below it, so rows starting at the same or nearby minutes stack downward, and a row at a block's start sits just under the block's title. Items pushed past 24:00 stack upward from it instead: the last ends at 24:00 and each earlier clamped item sits its height plus 4 above the next, so none is hidden.
- **AC-7**: When the visible week contains today, the now line shows at the current minute: a faint hairline across all seven days, the dark segment with a tick at its left over today's column (Figma `indicator-today-now`), drawn under the items. The gutter shows the exact time (`12:48`) in bold at the line and hides any hour label within 16 px of it. Both move each minute. In any other week there is no now line and no time label.
- **AC-8**: When the week view first mounts (page load, or coming back from month view), the scroll area's `scrollTop` is `clamp(8 + minuteToY(nowMin) − (clientHeight − 48) / 3, 0, scrollHeight − clientHeight)`, which puts the current time of day a third of the way down the visible hours below the header. Changing week with `←`, `→`, `T` or the date range keeps the scroll position.
- **AC-9**: Every item placed on a day has a time: `startMin` is a required `Minutes` for day placed tasks, notes, routines and processes and for every `RoutineRule`, enforced by the types; it is `null` only for a backlog task, a Stint's task or a Plan note. The fixtures give every former untimed day item a believable time, `checkFixture` reports a day item without a time, `compareDayItems` no longer has an "untimed first" case.
- **AC-10**: The grid is one Tab stop, and the one element with `tabIndex={0}` is the entry item: the item focused last (a click also sets it), else the selected item, else the first item of today (when today is in view), else the first item of Monday, else Monday's column. `↑` and `↓` move to the previous or next item of the same day; `Home` and `End` to the first and last. `←` and `→` move to the item in the next day whose top is nearest the current item's top, or to that day's column itself when it is empty. `←` on Monday or `→` on Sunday steps the week (`step(-1)` / `step(1)`) and focuses the item on the new Sunday or Monday whose top is nearest, or that day's column when it is empty. A held key (auto repeat) moves inside the week, and at a week edge it does nothing (still prevented). After any week change while focus was in the grid (arrows, `T`, the date range), focus moves to the new week's entry item instead of dropping to the page. Arrows, `Home` and `End` held with Meta, Control or Alt are left alone for the browser. While focus is in the grid, `←` and `→` never also step the week through the app wide binding, and letter shortcuts (`W` `M` `T` `C` `K` `S` `P`) still work. Focusing an item scrolls it into view clear of the sticky header.
- **AC-11**: Clicking an item, or `Enter` or `Space` on a focused one (the button's own click), selects it (visible selected state, `aria-current="true"`), focuses it (Safari does not focus buttons on click) and calls the `onOpenItem(date, id)` seam once, which does nothing until feature 14. Clicking an empty spot in a day clears the selection and calls the `onEmptyClick(date, minute)` seam with the minute under the pointer rounded down to 15, which does nothing until feature 13. `Escape` with an item selected and no overlay open clears the selection and does not also close the side panel. Changing week clears the selection.
- **AC-12**: The grid is a `region` labelled `Week of 14-20 Dec 2026` (the range label). Each day is a group labelled with its full date (`Monday 14 December`) holding a list of its items in day order; an empty day's focusable column is labelled `Monday 14 December, no items`. Each item is a button whose accessible name joins type, title, time, state and project with commas, leaving out parts that do not apply:
  - `Event, Kickoff call, 08:30 to 09:00, Product`
  - `Stint, Make something today, 08:15 to 09:50, Product`; a live one `Stint, untitled, from 10:05, running` (or `paused`)
  - `Task, Send the recap, 15:00, done, Product`; `Routine, Stretch, 07:30, daily`
  - `Process, Learn the new design tool, 09:00, 40%, Product`
  - `Note, Retro notes, 18:00`; `Reminder, Pick up the parcel, 17:30, Home`
  The title part is `untitled` when empty; the project part is left out when the item has no project or its project is deleted. The focused item shows the focus glow, and every grid story passes the Storybook a11y check.
- **AC-13**: A minute tick renders again only the now line, the gutter time label and the day column that holds a running or paused Stint; other day columns do not render again, measured with React's `Profiler` in a test. Nothing outside the grid renders on a minute tick.
- **AC-14**: Stories cover the grid on the fixture scenarios with the fixed `STORY_NOW`: default week, `emptyWeek`, `busyDay`, `overlapDay`, `runningStint`, `pausedStint`, `noProjects`, a week that does not contain today, and 768 px wide with the Plan panel open. Play functions check AC-6 (no covered title line in `overlapDay` and `busyDay`), AC-10 and AC-11. Grid stories mount the real keyboard registry listener and `NowProvider` with `STORY_NOW`, so the "never also steps the week" check and the clock are real.

## Decision

**Chosen option**: Option 1: a pure per day cascade layout with solid title lines, rendered as absolutely positioned items in a feature folder, with shared item parts in `src/ui` and grid geometry in `src/lib`.

The week view lives in `src/features/week-grid/`; a pure `layoutDay` turns one day's items into placed boxes (top, height, indent, draw order); the base item look (`CalendarBlock`, `CalendarRow`) lives in `src/ui/calendar-item/` for month view and the phone list to reuse; minute to pixel conversion lives in `src/lib/time-grid.ts` for features 13 and 20.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (small decisions settled here, each with the runner up):
- **Design source is Figma** file `XdMqWjEsKmr3gcvzPFwuHX`: `Weekly View` (`2614:13653`, the empty grid) and `Calendar Items by type` (`2617:670`, items). Read exact colors, the today chip, the now line tick and the label weights with the Figma MCP at build time; where Figma and this spec disagree on a value, Figma wins. Where they disagree on behavior (Figma draws a short event as a row and the running Stint flat over the paused one), this spec wins.
- **Pixels are design units, rendered in rem.** The layout works in design px at the 14 px root (hour 88, row 20, gap 4, indent 16, note 40) and the component writes `top` and `height` as `y / 14` rem, so the grid scales with the browser font setting like the rest of the app. New tokens `--grid-hour`, `--grid-gutter`, `--grid-header`, `--grid-row` go into `src/index.css` and `design.md`; the numeric constants in `src/lib/time-grid.ts` are checked against the CSS by a unit test, as the existing design system test does. Runner up: px everywhere (breaks the 14 px root rule in `design.md`).
- **Shared item parts go in `src/ui/calendar-item/`.** `CalendarBlock` and `CalendarRow` take display props (icon, title, tint, tone, selected), never an `Item`, so `src/ui` stays free of the data model; a small `calendarItemView(item, project)` in the feature maps an item to those props through an exhaustive switch on `type`. Features 15 and 16 add their details (meta chips, checkbox, repeat chip, running black, paused grey) to these parts. Runner up: parts inside the feature folder (month view and the phone list could not reuse them without breaking the import rule).
- **Geometry in `src/lib/time-grid.ts`**, layout in the feature. `minuteToY`, `yToMinute`, `snapDown(minute, 15)` and the constants are pure and needed by features 13 and 20; `layoutDay` is only the week grid's. Runner up: both in `src/lib` (the layout rules are week grid policy, not a shared helper).
- **One scroll container holds the header and the body**, the header `sticky top-0`, so the header and the columns always share the same width whatever the scrollbar takes. Runner up: a separate header row (misaligns by the scrollbar width on Windows).
- **A minute clock behind a context.** `NowProvider` in `src/app/clock.tsx` exposes `useMinuteNow(): Date`, updating on each minute boundary with one `setTimeout` chain; stories and tests mount it with a fixed date. It keeps its state inside itself and passes `children` through unchanged, so a tick renders only the components that call `useMinuteNow`: the now line, the gutter label and the live Stint's day column (AC-13). For about 100 ms after midnight the now line already reads 00:00 while `today` (moved by the existing midnight timer) is still yesterday, so the line briefly shows on the old day; accepted, it fixes itself on the next render. Runner up: `now` in the session store (one more global field, and a store subscriber that forgets a selector would render every minute).
- **`useToday()` is added to `src/data`** (reads `today` from the session store), since screens never import a store. The grid uses it for the today chip and the now line week check.
- **The live Stint is found with `useStint()`**, and its block height comes from `liveEndMin(item, clock, now)`. The live column is the one whose date equals `useStint().item.placement.date`; only that `DayColumn` calls `useMinuteNow()` and passes `liveEnd: { id, endMin }` into its layout. Every other column's layout input has no `now`, so it stays memoized. A paused Stint also grows to now, as spec 0004 defines: it holds its time until you stop it. Items placed after a live Stint may move once a minute as it grows; accepted.
- **`DayColumn` is `React.memo`.** It receives its own date, its items array, its live end (or none), whether it holds the selection or the entry item (as plain values for that column only), a stable project lookup (`useProjects()` result) and stable callbacks (`useCallback` or a ref read). Any data change rebuilds every day's array in `selectItemsInRange`, so all columns lay out again on any item change; that is cheap at 7 days and accepted. The guarantee that matters is the minute tick (AC-13).
- **Layout algorithm** (`layoutDay(entries, constants)`, pure; all values in design px):
  1. `layoutEntries` gives each entry `naturalTop = minuteToY(startMin)`, `height` (block: `max(20, minuteToY(end) − minuteToY(start))`; row 20; note 40), `solid` (block 20; row and note their full height) and sorts by `startMin`, then `height` descending, then `compareDayItems`. That order is the placement and draw order.
  2. For each entry in order, `top = naturalTop`. Every placed item is drawn below the new one, so the new item covers placed item `p`'s title line when `top < p.top + p.solid` and `top + height > p.top`. While any placed item is covered, set `top = p.top + p.solid + 4` for that `p` and check all placed items again. Since `top` only grows and placed items are finite, this ends.
  3. Two spans overlap when `a.top < b.top + b.height` and `b.top < a.top + a.height` (strict, on drawn heights, so a block ending at 10:00 does not overlap one starting at 10:00). Indent level = one more than the highest level among placed items it overlaps, else 0, capped at `min(3, floor(columnWidth / 4 / 16))`. The cap needs the column width, so `layoutDay` returns levels uncapped and the component applies the cap from the measured column width (one `ResizeObserver` on the grid).
  4. After all are placed, walk backward: the last item whose bottom passes `24 × 88` gets `top = 24 × 88 − height`; each earlier item whose bottom then passes the next clamped item's top gets `top = next.top − 4 − height`. This stacks clamped items upward from 24:00 (AC-6).
  Runner up: a two pass layout that also pulls items up to fill gaps (more code for a case the fixtures never show).
- **Arrow keys are handled on the grid element.** The grid's `onKeyDown` handles `←` `→` `↑` `↓` `Home` `End` and `Escape` (only with an item selected), calls `preventDefault()`, and the registry already ignores events that are `defaultPrevented` (spec 0005); React's root listener runs before the registry's `window` listener, so `view.previous` and `view.next` never also fire. Any of these keys with Meta, Control or Alt held is ignored and not prevented (browser back stays). `Enter` and `Space` are not handled: the button's native click selects, so the seam fires once. The next focus target comes from a pure `nextFocus(current, key, columns, repeat)`. Runner up: a `grid` scope in the registry (a scope means "an overlay is open" there, and pushing one would block `W` `M` `T`).
- **Focus after a week change.** Crossing a week stores a pending intent `{ edge: 'first' | 'last', top }` in a ref; the grid resolves it in a layout effect once the new week's columns render, then clears it. Any other week change while `document.activeElement` was inside the grid (`T`, the date range) sets the intent to the new week's entry item. The scroll area has `scroll-padding-top` equal to the header height so `focus()` never hides an item under it.
- **Focus identity is `(date, id)`, not `id`.** A process shows on several days with the same id, so selection, roving focus and React keys all use the pair. `lastFocused` is set on every focus inside the grid; when its item is no longer in view, the entry item falls back as AC-10 lists.
- **Selection is local state in the grid**, not in the view store and not in the URL. Feature 14's popup will own its own open state and anchor to the selected button. Runner up: a `selected` field in the view store (a second source of truth once the popup exists).
- **The now line is under the items** (Figma: the running block hides it) and exists only in the week that contains today; the hour gutter is always shown.
- **Hour labels sit centered on their line**, and the scroll content has 8 px of padding above 00:00 and below 24:00 so the first and last label are never clipped.
- **Initial scroll is computed by a pure `initialScrollTop(nowMin, clientHeight, scrollHeight)`** with the AC-8 formula and set once in a layout effect on mount, guarded by a ref so StrictMode's second run does nothing; in stories `now` comes from `NowProvider` with `STORY_NOW`. The grid component stays mounted across week changes (no `key` on the week), which is what keeps the scroll (AC-8).
- **Titles never wrap.** One line with an ellipsis in rows and blocks, as Figma does; the full title is in the accessible name. Notes show their body as plain text via `richTextToPlain` from `src/lib/rich-text.ts`, on one line cut with an ellipsis.
- **Columns never force a sideways scroll.** The body is a CSS grid of `60 + repeat(7, minmax(0, 1fr))` and each column has `min-w-0`, so text truncates instead of widening a column.
- **Week start stays Monday.** The columns come from `useVisibleRange()`, so when Settings (feature 24) adds a Sunday start, the grid follows without change.

## Feature design

**Layout** (from Figma `Weekly View` `2614:13653` and `Calendar Items by type` `2617:670`):

```
┌ calendar card (main) ────────────────────────────────────────────────────────┐
│ ┌ scroll area: overflow-y auto, holds header + body ────────────────────────┐ │
│ │ header (sticky top, h 48, bottom hairline):  [ ] Mon 12  Tue 13 [Wed 14] …│ │
│ │ body (24 × 88 + 8 top + 8 bottom):                                         │ │
│ │  gutter 60 │ day │ day │ day │ day │ day │ day │ day   (7 equal columns,   │ │
│ │  08:00 ────┼─────┼─────┼─────┼─────┼─────┼─────┼─────   column hairlines)   │ │
│ │  12:48 ━━━━┿━━━━━┿━━━━━┿█████┿━━━━━┿━━━━━┿━━━━━┿━━━━━   now line            │ │
│ └────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Items sit inside their day column, absolutely positioned: `left` = 3 + indent, `right` = 2 (Figma: 192 wide in a 197 column), `top` and `height` from the layout.
- Column hairlines and hour hairlines use the `border` color token; the now line's faint part is `border`, its dark part `foreground` (confirm both in Figma).

**Data model sketch** (no stored data is added; one type change to spec 0004, one pure result type, local state):

| Owner | Field | Type | Rules |
|---|---|---|---|
| `TaskItem` | `placement`, `startMin` | `{ placement: DayPlacement; startMin: Minutes } \| { placement: PlanPlacement<'backlog'> \| StintPlacement; startMin: null }` | a union on placement, so a day task always has a time |
| `NoteItem` | `placement`, `startMin` | `{ placement: DayPlacement; startMin: Minutes } \| { placement: PlanPlacement<'notes'>; startMin: null }` | same rule for notes |
| `RoutineItem`, `ProcessItem` | `startMin` | `Minutes` | always on a day, so always timed |
| `RoutineRule` | `startMin` | `Minutes` | every generated copy inherits a time |
| `EventItem`, `StintItem`, `ReminderItem` | `startMin` | `Minutes` | unchanged |
| `PlacedItem` (layout output) | `key`, `kind`, `top`, `height`, `level`, `order` | `string`, `'block' \| 'row'`, design px, design px, `number` (uncapped), `number` | `key` is the item id (unique within a day); `order` is draw order; the component caps `level` by column width and multiplies by 16 for the indent |
| Grid local state | `selected`, `lastFocused` | `{ date: DateKey; id: string } \| null` | cleared when the week changes |

**State transitions**: none stored. Selection: none → selected (click, `Enter`, `Space`) → none (empty click, `Escape`, week change).

**Interface surface** (no network API; these are the components, hooks and pure functions the build adds):

| Name | Kind | Key inputs | Key outputs | Notes |
|---|---|---|---|---|
| `WeekGrid` | component (`src/features/week-grid/`) | `onOpenItem?(date, id)`, `onEmptyClick?(date, minute)` | the week view | `App` passes it as the `calendar` slot when `view === 'week'`; both seams are no ops in Phase 1 |
| `layoutDay` | pure (`layout.ts`) | `readonly LayoutEntry[]` (`key`, `naturalTop`, `height`, `kind`) | `readonly PlacedItem[]` | AC-5, AC-6; unit tested |
| `layoutEntries` | pure (`layout.ts`) | day items, `liveEnd?: { id, endMin }` | `LayoutEntry[]` in day order | kind per type through an exhaustive switch |
| `nextFocus` | pure (`navigation.ts`) | current `(date, id)` or day, key, columns of placed items, `repeat` | target `(date, id)` or `{ date }` or `{ cross: -1 \| 1, edge, top }` | AC-10; unit tested |
| `itemAccessibleName` | pure (`labels.ts`) | item, project name | string | AC-12; unit tested |
| `dayHeaderLabel`, `dayFullLabel` | pure (`labels.ts`) | `DateKey` | `Mon 12`, `Monday 14 December` | `date-fns` `format` |
| `nowLabelHides` | pure (`labels.ts`) | hour, now minute | boolean | AC-7 (within 16 px) |
| `initialScrollTop` | pure (`scroll.ts`) | now minute, viewport height, content height | scroll top | AC-8 |
| `calendarItemView` | pure (`item-view.ts`) | item, project | `CalendarItemProps` (icon, title, isUntitled, tint, kind) | exhaustive switch, AC-4 |
| `minuteToY`, `yToMinute`, `snapDown`, `GRID` constants | pure (`src/lib/time-grid.ts`) | minutes or design px | design px or minutes | shared with 13 and 20 |
| `CalendarBlock`, `CalendarRow` | components (`src/ui/calendar-item/`) | icon, title, isUntitled, tint, selected, note body line | the base look | forwardRef buttons; stories of their own |
| `NowProvider`, `useMinuteNow` | context + hook (`src/app/clock.tsx`) | optional fixed `Date` | current `Date`, updated each minute | exported from `@/app` |
| `useToday` | hook (`src/data/hooks.ts`) | none | `DateKey` | exported from `@/data` |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Render columns | the seven dates | `useVisibleRange()` (spec 0005), `eachDateKey(from, to)` |
| Render items | each day's items, routine copies and shown processes | `useItemsInRange(from, to)` (spec 0004) |
| Day header | `Mon 12`, today chip | `dayHeaderLabel(date)`; today from `useToday()` |
| Item position | top, height | `startMin` (required on day items, AC-9), `endMin` for events and finished Stints, `liveEndMin(item, clock, now)` for the live Stint, constants in `src/lib/time-grid.ts` |
| Live Stint | which item is live, its clock | `useStint()` (spec 0004) |
| Current minute | now line position, time label, live Stint end | `useMinuteNow()` from `NowProvider` |
| Item fill | project tint | `useProjects()` → `colorKey` → `bg-project-<color>-tint`; `muted` when `projectId` is null, the project is missing, or `deleted` |
| Item icon and title | per type | `calendarItemView`: event `title`, Stint `title ?? 'untitled'`, task, routine, process and reminder `text`, note `title`; done state from `done` (task, routine) or `progress === 100` (process) |
| Note body line | one line of body text | `richTextToPlain(note.body)`, cut by CSS |
| Accessible names | item name, day label, grid label | `itemAccessibleName(item, project, liveState)` per AC-12: time from `formatMinutes` (`startMin`, plus `endMin` for events and finished Stints), state from `done`, `progress`, `repeat` or the live Stint's `status`, project name only when the project exists and is not deleted; `dayFullLabel`; `useRangeLabel()` (spec 0005) prefixed `Week of` |
| Indent cap | max levels | `min(3, floor(columnWidth / 4 / 16))`, column width from one `ResizeObserver` on the grid |
| Hour labels and now label | `08:00`, `12:48` | `formatMinutes` (spec 0004, 24 hour until Settings) |
| Initial scroll | scroll top | `initialScrollTop(minutesOfDay(now), clientHeight, scrollHeight)` |
| Week step from an edge | new week | `step(-1 \| 1)` from `@/app` (spec 0005) |
| Empty click minute | minute | `snapDown(yToMinute(pointerY), 15)` |

**Key invariants**:
- No placed item's span overlaps the title line of any item drawn below it (AC-6), clamped items included.
- `0 ≤ capped level ≤ 3`; `top ≥ 0`; `top + height ≤ 24 × 88` (a day holds 88 rows, far more than any real day).
- `layoutDay` and every helper above are pure: same input, same output, never mutate their input.
- A day placed item always has a `startMin` in 0 to 1439 (AC-9); events and Stints never cross midnight (spec 0004).
- Only one element in the grid has `tabIndex={0}` at a time.

**Security model**: none new. Client only, mock data, nothing persists, no user input leaves the page. Titles render as text, never as HTML.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path: the default fixture week renders at 1440 × 880 next to Figma `2617:670` by eye, scrolled to now, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-8**
- Overlap: `overlapDay` and `busyDay` have no covered title line and indents of 16 to 48, checked by a play function reading the placed boxes, plus `layoutDay` unit tests for same start rows, a row and a block at the same start (block first, row just under its title), a block ending where another starts (no overlap), four nested blocks (cap at 3), and eight rows at 23:50 (exact tops stacked upward from 24:00), verifies **AC-5**, **AC-6**
- Live time: with a fake clock, advancing one minute moves the now line and label and grows the running Stint, and a render counter shows other columns did not render, verifies **AC-3**, **AC-7**, **AC-13**
- Keyboard: Tab enters once, arrows move by day and time, `←` on Monday focuses last week's Sunday, a held `→` stops at Sunday, `←` in the grid does not push a second history entry, `T` from last week keeps focus in the grid, and `Alt+←` is not prevented, verifies **AC-10**
- Selection: click selects and calls the seam, `Escape` clears it while the Plan panel stays open, an empty click reports the 15 minute slot, verifies **AC-11**
- Model: `tsc` rejects a day task with `startMin: null`, `checkFixture` passes on every scenario, verifies **AC-9**
- Accessibility: names read as specified, a11y check passes on every grid story, verifies **AC-12**, **AC-14**

**Files** (target layout):

| Path | Holds |
|---|---|
| `src/data/types.ts`, `fixtures/*`, `selectors.ts`, `routines.ts` | The time rule (AC-9) and the fixture times |
| `src/data/hooks.ts`, `index.ts` | `useToday` |
| `src/lib/time-grid.ts` (+ test) | `GRID` constants, `minuteToY`, `yToMinute`, `snapDown`; a test checks them against `src/index.css` |
| `src/app/clock.tsx` (+ test), `src/app/index.ts` | `NowProvider`, `useMinuteNow` |
| `src/app/App.tsx` | `NowProvider` at the root; `WeekGrid` in the calendar slot for week view, `CalendarPlaceholder` kept for month view |
| `src/ui/calendar-item/` | `CalendarBlock`, `CalendarRow`, their stories |
| `src/features/week-grid/WeekGrid.tsx` | scroll area, header, gutter, columns, keyboard and selection |
| `src/features/week-grid/DayColumn.tsx` | one day: layout memo, items, empty click |
| `src/features/week-grid/NowLine.tsx` | now line and gutter time label |
| `src/features/week-grid/layout.ts`, `navigation.ts`, `labels.ts`, `scroll.ts`, `item-view.ts` (+ tests) | the pure helpers above |
| `src/features/week-grid/WeekGrid.stories.tsx` | AC-14 stories and play functions |
| `src/index.css`, `design.md` | grid tokens and a `## Week grid` section |

## Build plan

Facade: everything runs on fixtures. The model change goes first because the layout's types depend on it; then the frame, then items, then time, then interaction. Each milestone leaves the app working.

1. **Time required on day items.** Change `TaskItem` and `NoteItem` to placement unions, make `startMin` required on routines, processes and `RoutineRule`. Known edit sites: `fixtures/day-content.ts` (`start ?? null` for tasks and notes, and every `startMin: null` in its process and plan builders), `fixtures/build-fixtures.ts` (the routine rule with `startMin: null`), `routines.ts` (copies inherit `rule.startMin`), `checkFixture` (a day item needs a time; any other placement needs `null`), `selectors.ts` (`startMinOf` and the `?? -1` "untimed first" branches in `compareDayItems` go). Give `BUSY_DAY`, `FILLER_DAY`, `OVERLAP_DAY`, the processes and that rule believable times. Code that replaces a task's `placement` by spreading must also set `startMin`, or it will not type check; that is the intended guard. Add `useToday` (spec 0004 already points to this change). Satisfies **AC-9**
2. **Grid frame.** Tokens and `src/lib/time-grid.ts`; `WeekGrid` with the sticky header, gutter, hairlines and seven columns from `useVisibleRange`; today chip; `initialScrollTop` on mount and kept across weeks; wire it into the calendar slot for week view. Satisfies **AC-1**, **AC-2**, **AC-8**
3. **Items and layout.** `layoutEntries` and `layoutDay` with unit tests; `CalendarBlock` and `CalendarRow` in `src/ui/calendar-item/` with stories; `calendarItemView`; `DayColumn` placing items with a memoized layout; the live Stint's end from `liveEndMin`. Satisfies **AC-3**, **AC-4**, **AC-5**, **AC-6**
4. **Now line and minute clock.** `NowProvider` and `useMinuteNow`; `NowLine` with the gutter time label and hidden hour labels; only the live Stint's column reads `now`; render count test. Satisfies **AC-7**, **AC-13**
5. **Keyboard, selection and stories.** Roving focus, `nextFocus` with unit tests, week crossing with the pending focus intent, selection and the two seams, `Escape` handling, accessible names; the AC-14 stories with play functions; `design.md` section. Satisfies **AC-10**, **AC-11**, **AC-12**, **AC-14**

## Consequences

**Positive**:
- Every title on the grid is always readable, however crowded the day.
- Month view, the phone list and features 13, 15, 16 and 20 reuse the item parts, geometry and seams instead of building their own.
- The model now says what the product does: an item on a day has a time.

**Negative / tradeoffs**:
- A pushed down item sits a little below its real time (a stack of ten rows at 09:00 reaches about 10:40), so position is only exact for the first item of a stack; the accessible name and, later, the popup show the true time.
- Cascaded items lose up to 48 px of width; in narrow columns (about 80 px at 1024 px wide with a panel open) the indent cap drops to one level, so deep overlaps there look flatter.
- A big stack early in a day pushes every later item in that day down too, until the next free space; that is the price of never covering a title.
- Spec 0004's types change after it was accepted, so every switch on placement and every fixture touching tasks and notes is edited in milestone 1.
- Prototype migration (feature 32) must give every untimed MVP item a time; it can no longer carry `null` over.

**Neutral**:
- Notes are 40 tall rows, so they take more vertical room than other rows.
- `App` now mounts a minute timer for the whole app; the Stint bar (feature 17) can read the same clock.

## Follow-up

- [ ] Feature 32 (prototype data migration): its spec must pick the predictable time for untimed MVP items, since day items now require one.
- [ ] Feature 20 (move and resize): moving a backlog task onto a day gives it the drop time, and resizing should reuse `src/lib/time-grid.ts`.
- [ ] Features 15 and 16: extend `CalendarBlock` and `CalendarRow` with their details, keeping the 20 px title line, since the layout depends on it.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
