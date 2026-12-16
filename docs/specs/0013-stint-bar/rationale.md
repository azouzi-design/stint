# 0013. The Stint bar: rationale

## Context

Scope feature 17 fills the middle slot of the bottom bar (spec 0005), which until now is a stub that only takes focus on `K`. A Stint is the product's core loop: start a timed focus session, see it run, pause it, end it, and look back at it on the calendar. Spec 0011 already draws the running and paused Stint on the grid and in its popup, and spec 0004 gives one `StintClock` in the session store, but nothing yet writes that clock. Without this feature the Phase 1 shell can show a Stint but never start or end one.

The Figma file has three bar states (empty, running, paused) and no design for starting with a length or for time's up. The MVP (`prototype/MVP-SPECS.md`, Stint flow) has a full behavior baseline: a centered start overlay with a Min / Hr switch and a no timecap toggle, the fast path `⌘K`, `25`, `Enter`, discard in the first minute, an amber time's up overlay with extend and Done, and rules on how the wait after time's up and pauses are counted. The scope says the bar starts a Stint now and that the MVP time's up flow is carried into the new style; it also gives feature 30 the real timer (persistence, sync, sound, notifications, the close tab warning).

The forces: the build approach is Facade, so everything runs in memory on fixtures and must be checkable on a fake clock; the grid must not render more often than once a minute (spec 0006 AC-13), yet the bar's time ticks in seconds; shortcuts `⌘P` and `⌘esc` must work while typing, and `⌘P` collides with the browser's print; and the clock math has to be pure so feature 30 can reuse it unchanged. If this is left undecided, feature 30 would have to design the start interaction and the time's up flow while also wiring persistence, and the two would be built on inconsistent rules.

## Options considered

### Option 1: The MVP start overlay and time's up overlay, restyled

`K` opens a centered overlay over the calendar with a length field, a Min / Hr switch, a no timecap toggle, an optional name line and Start, exactly as the MVP; time's up reuses the same overlay in amber. The bar only shows state.

**Pros**:
- Matches the MVP behavior one to one, so existing users find nothing new.
- Visible controls teach the units and the no timecap choice.

**Cons**:
- The overlay has no Figma design, while the bar's empty state is clearly drawn as a field (`Start a Stint…`); it would add a second, undesigned start surface.
- More keys and more UI for the common case (`K`, `25`, `Enter`).

### Option 2: Inline start field in the bar, live bar with its own second tick, MVP time's up screen restyled (chosen)

The empty bar is a real text field with a small grammar (`25 Pitch deck`, `1.5h`, a name alone for no timecap, empty for no timecap). The live bar reads a second clock only it subscribes to. Time's up is derived from the clock and opens a restyled MVP time's up dialog with extend and Done.

**Pros**:
- Uses the designed empty state as it looks, and keeps the fastest path to a start.
- The grid stays on its minute tick; only a few small parts render each second.
- Every rule is a pure function on the clock, testable on a fake clock and reusable by feature 30.

**Cons**:
- The grammar must be learned; the preview chip is the only hint.
- The time's up dialog is still undesigned in Figma.

### Option 3: One click start, set the length later

`K` or a click starts a no timecap Stint at once; a length is set afterwards from the bar or the popup.

**Pros**:
- The literal reading of "`K` starts a Stint now"; zero typing.

**Cons**:
- Timed Stints, the MVP default, become two steps, and time's up needs a length editor on a live Stint, which no design or MVP rule covers.

## Rationale

Option 2 fits the forces best. The Figma empty state is a field with a placeholder and an ellipsis, so making it a real field honors the design instead of inventing an overlay the designer did not draw, and it keeps the MVP's fast path intact (`K`, `25`, `Enter`) while also allowing `K`, `Enter` for a no timecap start, which is the closest reading of the scope's "starts a Stint now". Option 1 is more discoverable, but it adds an undesigned screen to the most frequent action; Option 3 makes the common timed Stint slower and needs a live length editor nobody has specified.

The second clock exists because the bar needs seconds while the grid must keep its minute tick (spec 0006 AC-13): one hook, enabled only while a Stint runs, read only by the bar's time and the time's up dialog, keeps the cost to a few tiny renders per second. Deriving time's up from `startedAt + pausedMs + plannedMin`, rather than storing it, follows the MVP's hard won rule that a sleeping device must never write an old time's up over a newer extend, and capping focused time at the plan makes the block, the popup and the bar agree without any tick writing data.

The MVP time's up flow is carried over with only the look changed because the scope asks for exactly that, and because its rules (extend continues from zero, Done ends at the moment time ran out) are what make the recorded focused time honest. Two small departures are deliberate: a Stint under one minute is kept when it already holds tasks or notes (the v2 popup can hold tasks in that first minute, and silently losing them would be worse than an empty block), and the bar shows the time only, which follows the MVP and both Figma states and corrects a passing note in spec 0011.
