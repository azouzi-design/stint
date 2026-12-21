# Review, feat/notes-view (Notes view, spec 0014), 2026-12-17

**Reviewed by**: Claude Opus 5.5 (the code was written by Claude Sonnet 5.5)
**Scope**: 39 files, feat/notes-view vs main (merge base 64a12ec), narrowed to the Notes view feature
**Verdict**: Approve with nits

## Summary
The change turns the Notes stub into the two pane Notes dialog: a month grouped listbox with roving focus, a detail pane that edits through `updateNote`, a `⋯` menu that deletes, `Open in Notes` from the note popup, and a `note` value in the view store and URL. The code follows the spec closely, keeps logic in small pure helpers with frozen input tests, keeps the store invariant (`note` is null whenever `panel` is not `notes`) in every panel action, and the flow stories exercise almost every acceptance criterion including history length and focus. I found no correctness bugs that block merge; the findings are a focus edge case on close, a small unit test gap in url sync, and a handful of nits.

## Minor

### 🟡 Focus on close can land on a grid item that is scrolled out of sight, `src/app/shell/NotesOverlay.tsx:56`
**Problem**: On close, focus goes to the first `[data-item]` for the remembered note that passes `checkVisibility()`, and is moved there with `preventScroll: true`. `checkVisibility()` only says the element is rendered (not `display: none` or hidden); it does not say it is inside the scroll viewport. When Notes was opened from the URL (`?panel=notes` on load, or back or forward), the remembered note is the newest one, which can sit far down the week grid's scroll area, so focus lands on an item the user cannot see and the grid does not scroll to it. The old code also only moved focus when it was on the body; the new code moves it unconditionally.
**Why it matters**: A keyboard user closing Notes sees no focus ring anywhere (WCAG 2.4.7 visible focus, 2.4.11 focus not obscured). From the popup path this rarely shows, since the item was on screen when the popup opened, but the URL path hits it easily.
**Suggested fix**: Either drop `preventScroll` (or follow the focus with `scrollIntoView({ block: 'nearest' })`, as `focusNoteRow` already does), or only pick the grid item when its rectangle is inside its scroll container and otherwise fall back to `main`. A story that boots `?panel=notes` with the newest note out of the grid's view and closes with `Escape` would pin it.

### 🟡 The url sync for `note` has no unit test, `src/app/view/url-sync.ts:50`
**Problem**: `pick` now carries `note` and the subscriber gained `noteChanged`, but `url-sync.test.ts` was not touched. Boot with `?panel=notes&note=x`, a note only change being a replace (never a push), and back or forward reading `note` into the store are only covered indirectly by the App stories (`SelectWithKeyboard` checks history length, `BackAndForward` checks the round trip).
**Why it matters**: The rule "selecting never writes a new history entry" is a spec invariant; a later edit to the `moved` test in this subscriber could turn note changes into pushes and only a slower browser story would catch it.
**Suggested fix**: Add three small cases to `url-sync.test.ts` with the fake history adapter: boot restores `note`, `selectNote` replaces, and a listen event with `?panel=notes&note=y` sets the store's `note`. The `/test` step can take this.

### 🟡 Every key press in the list recomputes every row, including the full plain text of every body, `src/features/notes-view/NotesList.tsx:70`
**Problem**: Rows are rendered inline in the map, so a selection change (each `↑` or `↓`) rebuilds all rows: `noteRowLabel` runs `richTextToPlain` over each whole body (the `archive-long` note is 40 paragraphs, all converted to be cut by CSS), and `notes.indexOf(note)` per row makes the loop quadratic. `groupNotesByMonth` is also months times notes. The React Compiler cannot skip this because `selectedId` changes on every press.
**Why it matters**: Fine at fixture size, but the spec's own target ("a few hundred notes") with long bodies and a held arrow key is exactly the case `useDeferredValue` was added to keep smooth, and the list itself now does the heavy part synchronously.
**Suggested fix**: Move a row into its own small component taking `note`, `index`, `selected`, so the compiler memoizes rows whose props did not change; pass the index from a precomputed map instead of `indexOf`; optionally cap the plain text label to a few hundred characters in `noteRowLabel`.

## Nits
- ⚪ `src/features/notes-view/index.ts:2`, `focusNoteRow` is exported from the feature index but nothing outside the feature uses it; keep the public surface to what `NotesOverlay` needs.
- ⚪ `src/app/shell/NotesOverlay.tsx:13`, the lazy import reaches into `@/features/notes-view/NotesView` rather than the feature index; it is on purpose (the index comment says so) and needed for code splitting, but worth one line in the coming `notes-view/AGENTS.md` so it is not copied as a pattern.
- ⚪ `src/app/shell/NotesOverlay.tsx:24`, `useNotes()` runs (and re sorts all items) on every item change even while Notes is closed, only to fill `openedOn` on open; reading the notes inside the open branch, or resolving the id inside `NotesView` and handing it up, would avoid it.
- ⚪ `src/ui/Menu.tsx:64`, `onPointerMove` and `onPointerLeave` are set before `{...props}`, so a caller passing its own handler silently loses the closing guard; compose the two instead.
- ⚪ `src/features/notes-view/NoteDetail.tsx:31`, `Enter` in the title is swallowed and does nothing while the editor chunk is still loading (`body.current` is null); harmless, but the `preventDefault` could move inside the branch that actually moves focus.
- ⚪ `src/features/item-popup/note/NotePopup.tsx:53`, spec AC-7 asks for an 18 `text-edit` icon on `Open in Notes`, but `MenuItem` draws every icon at 14; the build matches the other menu rows, so update the spec line rather than the code.
- ⚪ `docs/specs/0014-notes-view/index.md:64`, the spec layout says padding 7, while the code and `design.md` say 6; align the spec with what was built.
- ⚪ `src/features/item-popup/AGENTS.md:11`, still lists `MoreMenu.tsx` as a shared file of the item popup; it moved to `src/ui/MoreMenu.tsx` (for `/sync`).

## Strengths
- The store invariant is enforced at every entry point: `openPanel`, `togglePanel` and `closePanel` all reset `note`, `selectNote` is a no op unless Notes is open, `parseUrlState` drops `note` without the notes panel, and `toSearch` never writes it without that panel. Each rule has a matching unit test.
- Delete is ordered correctly: the next selection is computed from the list before anything changes, `selectNote` runs before `deleteItem`, and focus is restored in the menu's `onCloseAutoFocus` after the menu has gone, so no stale selection and no focus fight.
- `ignoreWhileClosing` in `Menu.tsx` fixes the root cause of the focus theft after `Open in Notes` (Radix moving focus on pointer moves over a fading menu) for every menu, rather than patching the one caller.
- `MoreMenu` moved to `src/ui/` and `TEXT_MAX` to `src/lib/text.ts` instead of a feature importing another feature's internals; the new close reason `'notes'` went through the `never` checked switch.
- Pure helpers (`groupNotesByMonth`, `noteRowLabel`, `noteDateLine`, `resolveSelectedNote`, `selectionAfterDelete`) are small, total, and tested on frozen input, including the week across a year end.

## Test coverage
Unit tests cover all five pure helpers (AC-2, AC-10, AC-12), the URL parse and write of `note` including length and character limits, and the new view actions and their reset rules. The `notesArchive` scenario is registered in the scenarios test. The App flow stories cover the open view, keyboard selection with a history length check, `Enter` into title and body, the empty, long, untitled and narrow states, opening from the week popup and the month day popover, opening twice, back and forward, deleting through the last note, and a stale link. Gaps: no unit test for the `note` handling in `url-sync.ts` (see Minor), no story for closing Notes after a URL open where the remembered grid item is off screen, and no story for the rest of the spec's "Layering" scenario: app keys (`S`, `W`, `K`) staying quiet while Notes is open and `⌘P` still pausing a running Stint. (`Escape` inside the open `⋯` menu closing only the menu is covered by `DeleteThroughTheLast`.)
