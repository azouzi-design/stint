# 0007. Month view: rationale

The decision record for [index.md](index.md). `/develop` does not read this file.

## Context

The month view is where you plan a month at a glance: which days are full, which are free, what is coming. The MVP drew a month as spreadsheet rows that grew as tall as the busiest day, so the page scrolled and a busy Tuesday pushed the whole week down. The v2 design replaces that with fixed day cards that fill the screen (Figma `Monthly View` `2615:14106`), each holding a few items and a `+N items` line (`2617:1467`).

Forces:
- **A fixed card holds a fixed amount.** Figma's card at 1440 × 880 holds 4 items and the `+N` line. But a month has 4, 5 or 6 weeks, windows differ in height, and a side panel narrows the cards, so "4 items" is only true on one screen.
- **The edges of the month.** Figma greys the days before the 1st and after the last day. The view store's month range is the 1st to the last day, and the range label and the Stats panel depend on that meaning.
- **Reuse and the import rule.** The week grid already owns the item look, the item names and the seams features 13 and 14 will fill. The project forbids one feature reading another's internals.
- **Keyboard first.** A month holds 35 to 42 days and possibly hundreds of items; the app already owns `←` and `→` for stepping months; history entries are written for every date change (spec 0005 AC-6).
- **Performance rule from spec 0001.** A ticking clock must not redraw what does not change. The month shows no time, so it should not redraw at all on a tick.

## Options considered

### Option 1: CSS grid of memoized cards, one measured slot count, day by day focus (chosen)

A CSS grid of day cards whose rows share the card height down to a minimum. One `ResizeObserver` measures the row height, a pure function turns it into a slot count, and every card shows what fits plus `+N items`. Focus moves day by day; Enter opens a popover with the whole day.

**Pros**:
- Matches Figma at 1440 × 880 and stays correct in 4, 5 and 6 row months and on any window.
- One measurement and two pure functions; easy to test at the edges.
- The ARIA date grid pattern keyboard users already know.

**Cons**:
- The number of visible items changes with the window height.
- Keyboard users take two steps to reach an item.

### Option 2: Fixed 4 items per card, rows of fixed height, the page scrolls

Each card always shows 4 items and `+N`; rows have a fixed height, so a 6 row month or a short window scrolls.

**Pros**:
- The simplest: no measuring.
- A day always looks the same.

**Cons**:
- A 6 row month never fits the screen, unlike Figma.
- On a large screen the cards waste room; on a small one you scroll to see Sunday.

### Option 3: Cards grow with their content (the MVP way)

Each row is as tall as its busiest day; no `+N`.

**Pros**:
- Every item is visible without a popover.

**Cons**:
- One busy day pushes the whole month down; the month no longer reads at a glance, which is the point of the v2 design.
- Contradicts the scope row ("day cards with a few items each and `+N items`").

### Option 4: Item by item keyboard focus, like the week grid

Arrows move through items: `↑` `↓` inside a day, `←` `→` to the next day's item at the same row.

**Pros**:
- One step to an item.

**Cons**:
- Moving between weeks, reaching `+N items` and empty days each need their own rule; the week grid's rules took a long AC and do not map onto a grid of cards.
- Hidden items (behind `+N`) are unreachable without the popover anyway.

## Rationale

The force that decides it is that a card's room depends on the screen. Option 2 hardcodes the one screen Figma shows and breaks on the others; Option 3 throws away the fixed card that is the v2 month's whole idea. Measuring once and fitting every card to the same slot count keeps Figma's look where Figma is drawn and degrades predictably elsewhere, with `+N items` always telling the truth about what is hidden. The minimum row (header plus two slots) stops a short window from leaving cards with nothing but a `+N`.

For the keyboard, the day is the natural unit of a month, and the popover already has to exist for `+N items`, so Enter on a day reuses it rather than adding a second navigation mode inside cards (Option 4). Making the focused day the view's date means `W` opens the week you were looking at; writing that as a history replace (the AC-8 amendment to spec 0005) keeps the Back button meaning "the previous view or range", not "the previous arrow press".

The grid reads a wider range than the view store's month on purpose: the label and the Stats panel mean the month, while the grid needs whole weeks. Keeping `visibleRange` as it is and adding `monthGridWeeks` beside it avoids changing two finished features. Moving the item helpers to `src/lib` and `src/ui` follows the import rule and is what spec 0006 planned for when it put the item look in `src/ui/calendar-item/`.

The engineer chose these over the recommendations: the day number is not a control, Enter always opens the popover (an empty day says `Nothing on this day`), greyed days ignore clicks on their empty space, and narrow cards truncate titles rather than switching to icons. Each keeps the month simpler; the costs (a keyboard create path on busy days, very short titles at 768 px) are listed in the spec's Follow-up and Consequences.
