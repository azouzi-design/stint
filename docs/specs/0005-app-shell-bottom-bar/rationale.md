# 0005. App shell, bottom bar and keyboard registry: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md`; this file says why.

## Context

Phase 1 of the main app (scope feature 9) needs a page frame before any calendar screen can be built. The v2 design in Figma (`Stint Main`, frames `Weekly View` `2614:13653` and `navigation` `2615:14286`) moves all navigation from the MVP's top navbar into one bottom bar: a date range button (`C`), a Stint bar in the middle (`K`), Stats (`S`), Plan (`P`) and an avatar. Fourteen Phase 1 features (10 to 25) render inside or open from this frame, and most of them are built after it. The build approach is Facade (screens first on mock data), so the frame has to be useful before the things it opens exist.

Spec 0001 set the ground rules this feature must honor: query params only for URL state (`view`, `date`, `panel`, with push for view and date and replace for the panel), no router, an in house keyboard registry with one listener, a scope stack and a single bindings table, and the rule that single key shortcuts never fire while typing. It also says screens read state through hooks, never stores, and that a feature never imports another feature's internals. That last rule matters here: the bar hosts parts owned by features 12, 17, 22, 23 and 24.

The keyboard is load bearing for this product. The design adds many single letter shortcuts, and the user base includes people on AZERTY keyboards (the project already runs its tests in the Europe/Paris time zone). The MVP's shortcuts were scattered across components. Overlays (popups, menus, the Notes view) arrive in nearly every later feature, and each one must take the keyboard while open without breaking `Escape` handling that Radix already does.

Two parts of the frame have no v2 design: where Plan and Stats open (the MVP had a right drawer with hover peek tabs), and what the avatar shows before sign in exists (Phase 2). Without a decision here, each later feature would invent its own state, its own key listener and its own panel placement, and they would collide.

## Options considered

### Option 1: Composition root with slots, in house view store and registry, stub surfaces

The shell lives in `src/app/shell/`, takes later features' parts as `ReactNode` slots, owns the view store with URL sync and the keyboard registry with a scope stack, and ships small stubs (`Coming soon`) wired to real state for every surface the bar opens.

**Pros**:
- Every later feature fills a slot that already works: state, URL, shortcuts and focus are proven once.
- Respects the no cross feature import rule, since only `src/app` composes features.
- No new dependency, as spec 0001 intended.

**Cons**:
- More work in feature 9 than a visual shell, and testers see stubs for a while.
- The team owns the registry's edge cases (IME, layouts, Radix interplay).

### Option 2: Hotkey library and a router

Use a hotkey package for shortcuts and a client router for view and date.

**Pros**:
- Less code to write for key handling and history.
- Well trodden handling of modifiers and focus.

**Cons**:
- Spec 0001 already weighed this: the hotkey libraries checked were beta without element scoping or added a dependency for little gain, and a router brings host fallback rules for no benefit when all state is three query params.
- A library's scope model would still need wrapping to coordinate with Radix's dismiss layers.

### Option 3: Visual only shell now, state later

Render the frame and bar from Figma with buttons that show a pressed state but open nothing; feature 12 adds the view store and each feature adds its own shortcuts.

**Pros**:
- Fastest to ship, the smallest feature 9.
- No stub surfaces to replace later.

**Cons**:
- The scope's done line ("every bottom bar control and shortcut responds") would only be met cosmetically.
- The registry and view store would be built under pressure inside a feature that needs them, and several features would race to own them.

### Option 4: Thin real versions of the mini calendar and Stint bar inside feature 9

Build a minimal mini calendar and Stint bar here so the shell is usable end to end.

**Pros**:
- A usable app sooner.

**Cons**:
- Duplicates work that features 12 and 17 own, and both need their own specs (17 is marked as needing a decision).
- Makes feature 9 large and blurs ownership.

## Rationale

Option 1 fits the forces in Context best. Facade means the frame comes first, but a frame whose controls open nothing does not prove the wiring that fourteen features depend on; stubs with real state do, at the cost of a little throwaway copy. The engineer chose this explicitly, along with putting the whole view store (view, date, panel) and the `W` `M` `T` and arrow shortcuts in this feature, so feature 12 becomes a pure UI feature on top of state that already exists.

The registry design follows from the overlay problem. Radix already dismisses the top layer on `Escape` and marks that event handled, so the registry's job is narrower: ignore handled events, block app keys whenever an overlay scope is on top, and let each overlay bind its own keys. That keeps one `Escape` from closing two things, which is the most common bug in hand rolled shortcut code. Matching on the typed character (`event.key`) was the engineer's choice; it makes the chip on screen match the label on the keycap for AZERTY and QWERTZ users, at the known cost of non Latin layouts, which is recorded as a follow up.

Placing the shell, registry and view store in `src/app` rather than feature folders is the one place this spec changes spec 0001's folder sketch. The import rule makes it necessary: features must be able to import `useShortcut` and the view hooks, and the bar must be able to host other features' parts. For the side panels, the engineer kept the MVP's narrowing right side behavior without its peek tabs, which Figma does not show, plus an overlay fallback under 1024 px so the calendar never becomes too narrow to read.
