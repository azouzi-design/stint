# 0011. Rationale: Stint blocks and the Stint popup

Decision record for [index.md](index.md). `/develop` builds from `index.md`; this file says why.

## Context

The week grid (spec 0006) already places every Stint as a block as tall as its length, and the live one grows each minute. But all Stints look like events: the same tint, the same title line, nothing that says which one is running, how long you focused or how much of its task list you did. The scope (feature 15) asks for the three looks from Figma (finished, running in black, paused in gray, each with focused time and tasks done) and for the Stint popup, where the name, tasks and notes can be edited on fixtures.

Several pieces are already in place and fix the shape of the answer. Spec 0004 settled the model: a Stint is one `stint` item, its tasks are ordinary `task` items placed inside it, and the live time lives in a session clock that is never stored on the item. Spec 0006 decided that only the live Stint's day column reads the minute clock, so a tick does not redraw the week, and that the shared item look lives in `src/ui/calendar-item/` taking display props only. Spec 0010 built one item popup host with placement, switching, close reasons and focus rules, plus a project heart and a lazy notes editor, and left a `case 'stint'` for this feature to fill.

The forces are: keep the minute tick cheap (a running Stint is on screen most of the working day); keep `src/ui` free of the data model; reuse the popup host rather than grow a second; and stay inside Phase 1 (fixtures, nothing persists), without deciding the timer rules that feature 30 owns. Accessibility (WCAG AA) is a project rule, so information shown only in chips must also reach a screen reader. The Figma frames draw durations in decimal hours (`1.33h`), which differs from the length format the event popup already ships.

If this is not decided, the Stint bar (feature 17) and the real timer (feature 30) would each invent their own way to draw the live Stint, and feature 16 would build a second set of task actions and a second checkbox.

## Options considered

### Option 1: Tone and chips on the shared parts, a Stint body in the existing host, typed actions in `src/data`

`CalendarBlock` and `CalendarRow` gain a `tone` (`default`, `running`, `paused`), an optional title prefix and a chips slot. Pure helpers in `src/lib/calendar-item.ts` turn a Stint, its task counts and the live clock into those display props and into the extra name parts. The popup host renders a new `StintPopup` for `stint` items, reusing `PopupShell`, `ProjectHeart` and `RichTextField`. `src/data` adds `updateStint`, `addStintTask`, a generic `updateTask`, a cascading `deleteItem` and one derived task count selector.

**Pros**:
- One look for every item, so month rows, the phone list (feature 21) and later features get the Stint states for free.
- The host, close reasons and focus rules from spec 0010 are reused unchanged; a Stint only adds a `case`.
- `updateTask` and the checkbox are generic, so feature 16 reuses them.
- The minute tick stays inside the live column, because the live chip is computed where the clock is already read.

**Cons**:
- The shared parts get three more props, and `itemAccessibleName` a new argument, so tests and stories from specs 0006 and 0007 change.
- A tone that overrides the tint is one more rule to remember in the shared look.

### Option 2: A dedicated `StintBlock` and a Stint popup of its own

A new `StintBlock` component in `src/ui/` draws the three states, and the Stint popup is its own component mounted by `App`, beside the event popup host.

**Pros**:
- Each Stint part is self contained and easy to read.
- No change to the shared block and row props.

**Cons**:
- Two item looks to keep in step (radius, padding, focus ring, selected mark), and the month view would need its own Stint row too.
- A second popup host duplicates placement, switching, close reasons and the click away flag, exactly what spec 0010 built once; two hosts could also be open at the same time.

### Option 3: Stint branches inside the grid features

`DayColumn` and the month `ItemRow` check `item.type === 'stint'` and render the chips and colors inline; the popup body is added to the host as in Option 1, but the task actions are written inside the popup feature against local helpers.

**Pros**:
- Fewest files touched; quickest to ship.

**Cons**:
- Breaks the spec 0006 rule that the look lives in `src/ui` with display props, and the week and month views would duplicate the Stint branches.
- Task writes outside `src/data` break the project rule that screens never touch the store, and feature 16 would rewrite them.

## Rationale

Option 1 follows the seams the earlier specs deliberately left: spec 0006 said features 15 and 16 add their details (meta chips, running black, paused gray) to the shared parts, and spec 0010 said they add a body to the one host. Taking those seams costs a few props and a test update, while Option 2 would duplicate the hardest part of spec 0010 (placement and focus rules that took a full review cycle to get right) and Option 3 would break two project rules for a small saving.

The minute tick drove where the live chip is computed. The live column already calls `useMinuteNow()` to grow the block, so computing `focusedMinutes` there costs nothing new and keeps spec 0006 AC-13 true. The month view does not read the clock, which is why the month name leaves out the live focused time instead of making every month card render each minute.

Keeping focused time and times read only is a scope call, not a technical one: the MVP's correction rules (refuse a future end, 16 hour cap, past midnight) interact with the real timer and with v2's no midnight crossing invariant, and feature 30 owns that design. Showing them read only now delivers the scope's done line without settling those rules twice. Using `formatLength` instead of Figma's decimal hours keeps one duration format across the app; the difference is recorded as a follow up for the designer rather than silently shipped.
