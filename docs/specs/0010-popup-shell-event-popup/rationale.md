# 0010. Item popup host and the event popup: rationale

The decision record behind [index.md](index.md). `/develop` builds from the index; this file explains why.

## Context

Phase 1 can create items from the grid (spec 0009), but nothing can be edited: a new event stays `untitled`, one hour long, with no link or notes. Both grids already fire an `onOpenItem(date, id)` seam on a click or `Enter`, and `App` passes nothing to it. The scope asks for the event popup from Figma (`overlay-event`), with edits that save as they change, `Escape` and an outside click to close, and a popup that stays on screen near edges. It also leaves two questions open: what the heart does, and whether and how an event repeats (spec 0004 handed repeat to this feature, and the scope says "Events can repeat").

The parts are partly built. Spec 0002 delivered `PopupShell` (a non modal Radix Popover with the Figma header), `LinkField` (display only), `TextArea`, `IconButton`, `Menu` and `MetaChip`. What is missing is an editable title in the header, a time picker, a rich text editor (notes are TipTap JSON in the model), a way to anchor a popup to an item the grid renders, and the store actions to change or delete an item. TipTap is already a dependency; nothing mounts it yet.

Four more popups follow (Stint in 15; task, routine, process and reminder in 16), and they will all open from the same seam, sit beside an item, close the same way and block app shortcuts while open. Whatever this feature builds for opening and placing a popup is inherited by all of them. Getting the shape wrong here means three rewrites later.

The forces: the project's rules (functional core, immutable store updates, screens read through hooks, features never import each other, WCAG AA, one TipTap editor only on the item being edited); the Facade approach (fixtures, in memory, nothing persists, but the data shape must survive the Phase 3 swap); and the create menu's lesson that one click away should only cancel.

## Options considered

### Option 1: One popup host feature mounted by App, opened through a widened seam

A new `src/features/item-popup/` holds a host that resolves the open item and switches on its type, plus the event body. `App` holds which item is open; the grids report the id and a getter for the element it sits on through `onOpenItem(date, id, getAnchor)`. `PopupShell` anchors through a virtual anchor that calls the getter at every position update, so it always measures the live element. Repeat is one field on the event, with copies derived when reading.

**Pros**:
- One place opens, places, closes and guards every item popup; features 15 and 16 add a body, nothing else.
- Same wiring shape as the create menu (`App` connects grids and a feature), so the codebase has one pattern.
- The grids stay unaware of popups and the store.

**Cons**:
- The seam changes signature again, touching both grids and their stories.
- A virtual anchor with a live lookup is less obvious than wrapping the item in a Radix anchor.

### Option 2: Each grid renders its own popup around the clicked item

The week and month grids wrap the selected item in `PopupShell` with `anchor`, using the shell exactly as it exists.

**Pros**:
- No change to `PopupShell`'s anchoring; Radix sees a real anchor element.
- No seam change.

**Cons**:
- Two grids each import the popup feature, which breaks the rule that a feature never imports another feature's internals, or forces the popup into `src/ui` with store access it may not have.
- The month day popover and `+N` cases each need their own handling, twice.
- Every later popup is wired twice.

### Option 3: A centered modal dialog instead of an anchored popup

Open a modal editor in the middle of the screen, like the Notes overlay.

**Pros**:
- No anchoring or edge collision work; simple focus trapping.
- Room for a larger editor.

**Cons**:
- Not the Figma design, and loses the "edit it where it is" feel the MVP had.
- Modal blocks clicking straight from one event to the next.

### Option 4: Repeat as a rule plus stored copies, like routines

Store an event rule and generate copies, with stored overrides for edited days (the routine model of spec 0004).

**Pros**:
- "This day only" edits, skip dates and end dates come almost for free.
- One repeat model for routines and events.

**Cons**:
- Events have no per day state (routines are checked off per day), so overrides have no use in Phase 1.
- A second rule type, a second override path and more fixtures for a feature whose scope only asks that events can repeat.

## Rationale

Option 1 is chosen because four more popups depend on the answer, and only a single host gives them one place to open, place, close and guard. It matches the create menu's wiring (spec 0009), so `App` stays the one composition point and the grids stay free of popup and store knowledge, which the structure rules require. The virtual anchor is the price: the grids already render items with `data-item` attributes and know which element was clicked, so passing that element and looking it up live is small, and it also handles the hard cases (the event moving after a time change, the month `+N` and day popover rows) in one place.

Option 2 breaks the feature boundary and doubles every later popup. Option 3 fights the design and makes moving from one event to the next slower. For repeat, the field on the event (inside Option 1) is chosen over Option 4 because the routine model exists to hold per day state that events do not have; the field keeps the model honest now and leaves room for `skip` and `endDate` when "this day only" becomes a real need. Sharing the scheduling `switch` through `isRepeatDay` keeps the one thing both repeats must agree on (which days count) in one function.

The heart follows spec 0004 (project assignment, no favorite). Building its picking menu here, rather than leaving a dead button for feature 19, gives the popup a working header now and gives feature 19 a single menu to extend. TipTap is used for notes because the model already stores TipTap JSON and two later features need the same editor; loading it lazily keeps it off the first paint. Every call in the index was made unattended (autopilot), taking the recommended pick each time; any of them can be revisited before `/develop` starts.
