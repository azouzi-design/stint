# 0014. The Notes view: rationale

## Context

Scope feature 18 asks for a large panel listing every note grouped by month, with the selected note open beside it, opened from a note, newest first, where editing a note updates its item on the grid. Spec 0005 already reserved the place: `?panel=notes` opens an eager Radix Dialog (`NotesOverlay`) that holds the `notes` shortcut scope and shows a lazy `Coming soon` body. Spec 0004 already provides `useNotes()` (every note, newest day first) and `noteDate()` (a Plan note counts as the first day of its week or month), and spec 0012 gave notes a popup with a title, a heart and a rich text body that saves through `updateNote`.

The Figma file has one frame for this view (`Notes`, `2618:2602`): a 1108 by 660 dialog over a veil, a header with the icon, `Notes`, a `⋯` button and close, a 240 wide list with month headers (`Dec 2026`) and two line rows (a label and `Wed 14`), and a wide detail card with a title and body. It shows no add control, no heart, no search, and no empty state. The note popup has no Figma frame at all, so how you get from a note to this view is undesigned.

Forces: Phase 1 is a facade on fixtures (nothing persists), so the work is the screen and its state, not storage. The shell's rules are strict: view state lives in the URL (reload and back must work), overlays block app keys, a feature never imports another's internals, a TipTap editor mounts only on the item being edited, and every control is keyboard reachable with WCAG AA. Notes can be blank (spec 0012), can sit in the Plan panel with no day, and the Plan panel itself (feature 22) is not built yet.

If nothing is decided here, `/develop` would have to invent where the selection lives, how the view is opened, which notes it lists, what a row says when a note has no title, and where focus goes when the dialog opens and closes; each is load bearing for the URL, the keyboard and the tests.

## Options considered

### Option 1: Grow the existing dialog, selection in the view store and URL

Keep spec 0005's eager `NotesOverlay` (Radix Dialog, `notes` scope, lazy body), size it to the Figma frame, and add a `note` value to the view store written to the URL. A new `notes-view` feature supplies the lazy body (list plus detail) and a small eager `⋯` menu. Open it from the note popup's `⋯` menu.

**Pros**:
- Reuses every shell rule already tested: scope, `Escape`, veil click, back button, lazy chunk failure.
- Reload, back and a shared link keep the selected note; the eager menu and the lazy body read one value.
- Matches the Figma frame and its modal veil.

**Cons**:
- The URL state grows a value whose validity depends on `panel`, plus a stale id rule.
- The modal hides the grid while you write.

### Option 2: Same dialog, selection as local state

As Option 1, but the selected note lives in `NotesView` state, set from a prop or a one shot value when opened from a popup.

**Pros**:
- No change to the view store or URL parsing.
- Fewer moving parts.

**Cons**:
- Reload or back loses the note you were on, unlike every other piece of shell state.
- The eager header `⋯` cannot reach the selection without lifting state into the shell anyway.

### Option 3: A non modal side panel like Plan and Stats

Render Notes in the right side panel slot with a narrow list and a detail below it, the grid staying live beside it.

**Pros**:
- You can keep using the calendar while a note is open.
- Same frame as Plan and Stats.

**Cons**:
- Contradicts the Figma frame (1108 wide, two panes side by side).
- Spec 0005 built Notes as a modal and its key blocking depends on that; a side panel needs new focus and scope rules.
- A side panel is too narrow for comfortable long form writing, the job of this view.

### Option 4: Its own route (`/notes`)

A separate page instead of an overlay.

**Pros**:
- Plenty of room, a clean URL.

**Cons**:
- The app is one screen with view state in query params (spec 0005); a route adds a router for one view.
- You lose the calendar context entirely, and closing is navigation instead of a dialog close.

## Rationale

Option 1 wins because it fits both sources of truth at once: the Figma frame is a modal dialog, and spec 0005 already built exactly that dialog with its scope, focus and lazy loading rules proven by tests. The only real addition is where the selection lives. Spec 0005 made a firm rule that shell state survives reload and back through the URL, and the header's `⋯` menu (eager, so it works even when the body chunk fails) must act on the same selection as the lazy body, so the view store is the natural owner. Option 2 saves a few lines but breaks that rule and still needs the selection lifted.

Making null mean "the first note" keeps the default unwritten (spec 0005 never writes defaults) and turns a stale link into the first note instead of an error. Selection uses history replace because stepping back through twenty notes before leaving the dialog would be a trap.

Listing Plan notes too follows the scope's "every note" and costs nothing, since `noteDate` already places them. The row label falls back from title to body because notes made from the grid often have only a body; a list of `untitled` rows would make the view useless for exactly the notes it is meant to surface. Opening from the popup's `⋯` menu avoids an undesigned header control and a new icon, at the price of being one click deeper; a global key is deferred until there is a visible entry point to teach it, since `N` is taken by the create menu.
