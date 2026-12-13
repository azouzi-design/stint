# 0006. Week time grid: rationale

The decision record for [index.md](index.md). `/develop` does not read this file.

## Context

The week view is the screen people live in. The v2 design replaces the MVP's spreadsheet rows with a time grid: hours down the side and every item at its time. That raises problems the MVP never had:
- **Overlap.** Two things planned at once must both stay readable.
- **Size.** Items have very different heights. A 20 px task sits next to a 4 hour event.
- **Now.** The grid has to show the current time and open on it.

The Figma frames (`2614:13653` empty, `2617:670` busy) settle the look but not the behavior. They draw a running Stint flat over a paused one, and a short event as a row. Neither generalizes into a rule.

Forces:
- **Readability over exactness.** Scope row 10 asks that "overlapping items stay readable". Titles are one line, and the columns get narrow: about 80 px at 1024 px wide with a panel open.
- **Reuse.** The project's import rule forbids features importing each other. Yet month view (11), the phone list (21), the create menu (13), the item features (15, 16) and move and resize (20) all need parts of what the grid builds.
- **Spec 0001's performance rule.** A ticking clock must not draw the whole grid again. Here it has to move a line and grow one block every minute.
- **The model allows untimed day items, the product never creates them.** Spec 0004 kept `startMin: null` from the MVP. In v2, creating an item always gives it a time: the slot you clicked, or now for a Stint started from the bar. Untimed items only come from fixtures and, later, migrated MVP data.
- **Keyboard first.** A busy week holds 60 or more items, and the app already owns `←` and `→` for stepping weeks.

## Options considered

### Option 1: Cascade with solid title lines, pure per day layout (chosen)

Items are drawn in day order, later on top, shifted 16 px per overlap level (at most 3). The top 20 px of every item (its title line) is solid: an item that would cover one moves just below it. Layout is a pure function per day, and items are absolutely positioned.

**Pros**:
- Every title is always readable.
- Items keep most of the column width, which matters at 80 px columns.
- Close to the Figma Saturday look.
- One rule covers rows stacking and rows meeting blocks.

**Cons**:
- An item that gets pushed sits below its real minute.
- The lower part of a covered block can be hidden, so its meta chips may be partly covered.
- The algorithm is custom, so it needs its own tests.

### Option 2: Side by side columns

Overlapping items split the day into equal columns (the Google Calendar model).

**Pros**:
- Nothing is ever covered.
- Each item sits at its exact time.
- A well known algorithm.

**Cons**:
- Three overlapping items in an 80 px column leave about 26 px each: titles become unreadable.
- Compact rows that share a minute still need a separate stacking rule.

### Option 3: Flat stacking, exactly as drawn in Figma

A later item is drawn fully over the earlier one, with no shift.

**Pros**:
- The simplest code.
- Exactly matches the Figma Saturday frame.

**Cons**:
- A covered item can vanish entirely.
- This fails the scope's "overlapping items stay readable".

### Option 4: CSS grid rows per 5 minutes

Each item spans grid rows from its start to its end, and the browser places it.

**Pros**:
- Almost no layout code.
- Native placement.

**Cons**:
- CSS grid cannot push an item below another's title or indent a cascade.
- Overlapping items either collide or need manual columns anyway.
- A 5 minute row grid also fights the 20 px minimum height.

## Rationale

Readability in narrow columns is the force that decides it. Side by side columns (option 2) are the textbook answer, but they divide an 80 px column and lose the titles. Flat stacking (option 3) loses whole items. A cascade keeps width, and the solid title line rule removes its one failure, where a later item lands on an earlier item's title. You picked cascade with a 16 px indent and the title line rule. The cost is that a pushed item sits a little below its real minute. The accessible name, and later the popup, still state the true time. CSS grid (option 4) cannot express either rule.

**Pure layout per day** follows `AGENTS.md`'s functional style. It is unit testable with plain input and output, and it gives the minute clock a clean boundary. Only the day holding a live Stint passes `now` into its layout, so spec 0001's rule holds without extra machinery.

**The time rule moves into the types.** It is the cheapest point to fix the mismatch between model and product. The only data is fixtures, and the grid would otherwise need a "no time" area for a state you never create. Migration (feature 32) already planned to give untimed MVP items a predictable time.

**Always blocks for events and Stints, never rows**, at a minimum height of 20, is your call. It keeps one rule per type instead of a length threshold. A very short block then behaves like a row in the layout, because its whole height is its title line.

**The keyboard model** is roving focus with one Tab stop and arrows inside. It is the standard composite widget pattern, and the grid prevents the default on arrows so the app wide week step never fires twice. Crossing into the next week at the edges is your call. The guard is that auto repeat never crosses a week, so holding `→` stops at Sunday instead of streaming through weeks and history entries.
