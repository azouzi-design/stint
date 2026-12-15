# 0009. Create menu on the grid: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md`; this file is the why.

## Context

Phase 1 is a clickable shell on mock data (the Facade approach). The week grid (spec 0006) and the month view (spec 0007) already report a click on empty space through an `onEmptyClick(date, minute)` seam that does nothing yet, and the design system (spec 0002) already has the `Menu` parts, drawn from Figma `Element creation 1/2`. What is missing is the step in between: what the click opens, what each choice makes, and where focus and selection go afterwards.

Three things shape the problem. First, the popups that would let you name and time a new item (features 14 to 16) do not exist yet, so whatever this feature creates must be useful, or at least harmless, without them. Second, the data layer (spec 0004) has only read paths: this is the first write, and it sets the pattern every later edit follows, so it must stay pure at its core and immutable. Third, the Stint model allows one live Stint with a clock, while the scope says a Stint started from the bottom bar starts now; a Stint made on a grid slot has to mean something that does not fight that.

The MVP's creation model (a spreadsheet row you type into, with a time at the start turning it into an event) does not carry over: the v2 grid gives every item a time from where you click, so a typed time is no longer needed to place an event. The scope left that question, and keyboard access, for this spec.

Not deciding leaves the seams dead, blocks features 14 to 16 from ever showing a fresh item, and leaves the first write to the data store to be invented inside a popup feature.

## Options considered

### Option 1: One modal create menu mounted by App, opened through a widened seam

A `create-menu` feature renders one modal `Menu` anchored at the pointer. Both grids pass a `CreateRequest` (day, minute, point) up through `onEmptyClick`; `App` holds it and renders the menu. A pick calls a pure builder plus a store action, closes the menu and hands the new id back to the grid as a `reveal` prop, which the grid consumes in a layout effect once the item has rendered, selecting it with its own state.

**Pros**:
- One menu, one set of bindings, one place for the Stint rule; the grids stay ignorant of creation.
- Selection stays local to each grid, as specs 0006 and 0007 built it.
- Modal behavior gives "click away only closes" for free and keeps the menu pinned to its point.

**Cons**:
- The seam signature changes on both grids and their stories.
- A modal menu eats the first outside click, even on the bottom bar.

### Option 2: Each grid renders its own menu

The week grid and the month view each render a create menu inside the clicked column or card, using a shared menu part from `src/ui`.

**Pros**:
- No seam change; the anchor is a real element in the grid.
- Selection after a pick is trivial, inside the same component.

**Cons**:
- `src/ui` would need the data action and the live Stint hook, or each grid would duplicate the wiring.
- Two places to keep the rows, bindings and Stint rule in step; feature 21 (phone list) would make a third.

### Option 3: Lift selection into a store and let App reveal by signal

Keep `onEmptyClick(date, minute)`, open the menu from `App` at the last pointer position, and after a pick write a "reveal this id" value into the view store that both grids watch.

**Pros**:
- The seam keeps its signature.
- Any future feature (search, Notes view) could reveal an item the same way.

**Cons**:
- Moves grid selection into shared state for one caller, with effects in two grids to watch and clear it.
- The pointer position has to be captured outside the click handler, which is fragile.

### Option 4: Create on the first click, no menu

Clicking a slot makes a task right away (the commonest type), with the type changed later in its popup.

**Pros**:
- Fastest path for the common case; nothing to build but the action.

**Cons**:
- Not the design: Figma and the scope show a four row menu.
- Every stray click leaves an `untitled` task behind, with no popup yet to remove it.

## Rationale

Option 1 fits the forces best. The Facade approach wants each Phase 1 feature to fill its own seam and nothing more, and the grids were built with exactly this seam in mind; widening it to carry the pointer, plus one `reveal` prop coming back, is a small, typed change that keeps selection where specs 0006 and 0007 put it. A first draft passed a `reveal(id)` callback inside the request; the cross check showed it would run before the new item renders and close over a stale week, so the id now comes back as a prop the grid consumes after render. Option 2 duplicates the menu per view and pulls data access into `src/ui`, against the structure rule in `AGENTS.md`. Option 3 solves a general problem (reveal from anywhere) that nobody has yet, at the cost of moving grid state into a store. Option 4 contradicts the design.

Making the menu modal is what turns your "a click away just closes" answer into something that holds everywhere without extra state. Its cost (one extra click to act elsewhere) is the same behavior you chose, applied consistently.

You chose a grid Stint that can sit on any slot, past or future, ending after now if needed, and recording 0 focused minutes. Within the current model that is a `finished` Stint with `focusedMin` 0: it keeps the one live Stint rule intact (the clock is never touched) and keeps Stats honest. It does stretch the meaning of "finished" to cover a planned block, so the spec makes that explicit (the fixture check and the `focusedMin` doc now allow 0 focus), and the follow ups ask features 15, 23 and 30 to settle editing, counting and starting such a block. The default length of one hour follows Figma `Element creation 2/2`; you pointed out that the popup's time pickers set the real times, so the default only has to be sensible until then.

Skipping a keyboard way to open the menu was your call for now. It keeps this feature small, but it is a real accessibility gap (WCAG 2.1.1), so it is written down as a negative consequence and a follow up rather than left implicit.
