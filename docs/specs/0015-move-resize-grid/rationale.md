# 0015. Move and resize on the grid: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md` and can skip this file.

## Context

The week grid (spec 0006) and month view (spec 0007) show every item at its day and time, and the popups (specs 0010 to 0012) edit an item's words, but nothing yet moves an item. In a calendar you plan in, moving is the most frequent edit: a meeting slips, a task waits for tomorrow, a Stint ran longer than planned. Today the only way to change a time is the event popup's lists, and tasks, notes, reminders, routines, processes and Stints cannot change day or time at all. Feature 20 in the scope asks for dragging to another day or time, stretching events and Stints, and a right click menu with copy, cut, paste and clear, done when "cut and paste can move an item to another week or month".

Several earlier specs left questions here on purpose: how a repeating event's copy moves (0010), how a process is paused, resumed and moved (0012), what a month drop does to the time and whether greyed cards accept drops (0007), and where moving and stretching a Stint stops (0011). The MVP (`prototype/MVP-SPECS.md`) is the behavior baseline: drag anything anywhere visible, right click Copy, Cut, Paste, Clear, cut removes at once, a routine copy keeps its original date when moved, a process is paused from tomorrow and comes back on the target day.

The forces: Phase 1 is a validated shell on an in memory store (Facade), so nothing persists and there is no server; the project rules want logic in pure functions with plain tests, and screens that never import a store; spec 0006 holds a strict render budget (a minute tick renders only the now line and the live Stint), and the month view holds hundreds of rows; the project bar is WCAG AA, and WCAG 2.5.7 asks that anything done by dragging also works with a single pointer, while 2.1.1 asks for a keyboard path; `@dnd-kit/core` 6 is already installed and spec 0001 chose it for moving, with plain pointer events for resizing. Phones are out of reach here: they get a separate day list (feature 21).

Not deciding leaves the grids read only for time and day, blocks the Plan panel's drag onto a day (feature 22), and leaves the month view unable to plan beyond the screen.

## Options considered

### Option 1: our own pointer controller for move and resize, pure move rules, an in memory clipboard, one shared context menu

One small pointer controller serves both grids and the resize: a delegated `pointerdown` on the grid body, pointer capture, a 4 px start threshold, `elementFromPoint` to find the `[data-column]` or `[data-day]` under the pointer, Escape to cancel, its own auto scroll, and a drag layer that is the only thing that renders while the pointer moves. Its state machine (`dragStep`) is a pure function. Every move, resize, cut, paste and clear is a pure function over `{ items, rules }` in `src/data`, with per type rules for routine copies, repeating event series and processes. The clipboard is a session store value. One Radix Context Menu wraps the calendar slot and reads its target from the DOM when it opens; the same actions get app key bindings and `Shift` arrow moves in the grid.

**Pros**:
- Exact geometry: the drop minute comes from the pointer's place in a column, which stays right while the grid scrolls.
- Only the drag layer renders during a drag, keeping spec 0006's render budget and the month view's hundreds of rows cheap.
- One controller for move and resize, on both views.
- One rule set serves drag, keys and paste, all tested with plain input and output asserts.

**Cons**:
- About 200 lines of input code to own (capture, auto scroll, Escape, the click after a drag) instead of a library's.
- The menu and the controller read `data-*` attributes from the DOM, a quiet contract between the grids and these parts.
- Departs from the library spec 0001 named for moving (that spec left the details to this feature).

### Option 2: `@dnd-kit/core` for moving, pointer events for the resize

dnd-kit handles the drag: a `PointerSensor` with a 4 px threshold, columns and cards as droppables, items as draggables, auto scroll, Escape cancel, a `DragOverlay` for the month row. Resizing uses pointer capture on the bottom edge. The move rules, clipboard and menu are as in Option 1.

**Pros**:
- Reuses the installed library spec 0001 picked and the MVP proved on this product.
- Auto scroll, Escape and the start threshold come for free.

**Cons**:
- In dnd-kit 6, every `useDraggable` and `useDroppable` reads a context that changes each time the drop target changes, so every item and column renders on each column crossing, against the render budget.
- Its drop detection follows the dragged rect, and its `delta` ignores scrolling during the drag, so the week's drop minute needs extra fixes (`pointerWithin`, a scroll offset).
- Two input systems (dnd-kit and raw pointer events) for one grid; making dnd-kit do the resize too would nest two draggables on one block.

### Option 3: native HTML5 drag and drop

Use `draggable` attributes and `dragover` and `drop` events, with no library.

**Pros**:
- No library code at all.

**Cons**:
- The browser draws its own ghost image, which cannot show a snapped time label or the item's real look.
- No pointer position during `dragover` throttling control, no Escape hook, poor auto scroll in a scrolling container, and no touch support for later.
- About as much custom code as Option 1, with less control over what the user sees.

### Option 4: no dragging; move through popups and the menu only

Add date and time fields to every popup, plus the context menu with cut and paste.

**Pros**:
- The smallest build, fully keyboard reachable by nature.

**Cons**:
- The scope's done line asks for dragging and stretching; a calendar without them feels broken next to the MVP.
- Every popup grows date and time fields, and a Stint's times are deliberately read only until feature 30.

## Rationale

Option 1 keeps the decision spec 0001 made (a drag for moving, plain pointer events for resizing) but drops the library for grid moves, which is the detail spec 0001 left to this feature. A first draft picked dnd-kit (Option 2); the cross check showed that dnd-kit's context renders every draggable and droppable each time the drop target changes, and that its pointer delta drifts once the grid auto scrolls. On a week grid the drop is pure geometry (which column, how far down), so the library adds little beyond auto scroll and Escape, both short to write, while its render cost runs against spec 0006's budget and the month view's hundreds of rows. One controller of our own, with its state machine as a pure function, also serves the resize, so there is one input system instead of two. dnd-kit stays installed for list reordering, where its sortable part does real work.

The pure rule set is the load bearing part. Routine copies, repeating series and processes each move differently, and the same rules must hold for a drag, a `Shift` arrow and a paste. Putting them in `src/data` as functions over `{ items, rules }` follows the project's functional style, keeps screens away from the stores, and lets each rule be tested with plain asserts, including the process pauses, which are the easiest place to get history wrong.

The clipboard stays in memory because Phase 1 persists nothing and an item snapshot is not text; the system clipboard would add a permission prompt and a parser for no gain yet. A single context menu around the calendar keeps the month view's rows cheap and works the same on both views. The keyboard moves are what make this feature pass WCAG 2.5.7 for Stints, whose times have no other editor in Phase 1, and they reuse the same pure rules, so they add little code. `Shift` was chosen over `Alt` because spec 0006 leaves `Alt` with arrows to the browser (Back and Forward on Windows).
