# 0014. The Notes view: every note in one place

**Date**: 2026-12-17
**Status**: In Progress

## Summary

The Notes overlay that spec 0005 left as a `Coming soon` stub becomes the real Notes view from Figma: a large dialog with every note listed on the left, grouped by month with the newest first, and the selected note open on the right (its title and body, ready to edit). You open it from a note's popup (`⋯`, then `Open in Notes`) or from the address (`?panel=notes`), and the selected note is kept in the address too (`&note=<id>`), so reload and sharing keep your place. Edits save as you type through the same action the note popup uses, so the note on the calendar changes at once. Like all of Phase 1 it runs on mock data and nothing is saved past a reload.

## Requirements

**User stories**:
- As someone who writes notes on my days, I want to read them all in one list, newest first by month, so that I can find what I wrote last week without hunting through the calendar.
- As someone reading a note in its small popup, I want to open it big, so that a long note is comfortable to read and write.
- As someone editing in the Notes view, I want my changes to show on the calendar at once, so that there is only ever one version of a note.

**Acceptance criteria**:
- **AC-1**: With `panel` set to `notes`, the dialog matches Figma `Notes` (`2618:2602`, in `Edit element` `2618:2435`): at most 1108 wide and 660 tall, shrinking to the viewport minus the 16 margin, the `PopupShell` look (`background`, radius 16, `border`, `shadow-overlay`) on the existing `bg-inverse/20` veil. A 36 tall header holds the 18 `text-edit` icon, `Notes` (14 semibold), then a `⋯` icon button and the close icon button (both ghost, `More actions` and `Close Notes`). Below it, a 240 wide list card on the left and the detail card filling the rest, both outlined, radius 12, gap 6. The dialog is modal and named `Notes`.
- **AC-2**: The list shows every note `useNotes()` returns (day notes and Plan notes), in that order, under one header per calendar month of the note's day (`noteDate`): `MMM yyyy` (`Dec 2026`) in `foreground-tertiary`, 38 tall. Each row is 57 tall with two lines cut with an ellipsis: the label (the title; when the title is blank, the body as plain text through `richTextToPlain`, the same text the grid row shows, cut by CSS; when both are blank, `untitled` in `foreground-tertiary`) and the date line in `foreground-tertiary`: `EEE d` (`Wed 14`) for a day note, `Week · Dec 14 – 20` for a week Plan note, `Month · December` for a month Plan note. The selected row has the `muted` fill and its label in `foreground` semibold; other labels are `foreground-secondary`. The list scrolls on its own; the header and the detail stay put. A long list renders every row (no paging in Phase 1).
- **AC-3**: The selected note is the one whose id is the URL `note` value; with no `note` value, the first note of the list. The detail card shows that note: a title field (14 semibold, labelled `Title`, placeholder `Name this note`, at most 200 characters, `''` allowed) and under it the shared `RichTextField` (labelled `Note`, placeholder `Write a note`), the editor mounted only for the selected note and mounted again when the selection changes (the detail follows a deferred copy of the selection, `useDeferredValue`, so holding `↓` stays smooth). `Enter` in the title moves focus to the end of the body; `Escape` anywhere in the dialog closes Notes (an open `⋯` menu closes first). The detail card scrolls on its own when the body is long.
- **AC-4**: Every change in the title or body saves at once through `updateNote` (the rules of spec 0012 AC-16: the title kept as typed, a textless body saved as an empty document). The note's row in the list, and its item on the week grid and month cards behind the veil, show the new title and first line at once, and still do after Notes closes.
- **AC-5**: A click on a row (or `Enter` or `Space` on a focused row) selects it: the detail shows that note and the URL `note` becomes its id with a history replace (no new back step). Selecting the first note of the list from the list removes `note` from the URL instead (default values are never written, spec 0005 AC-7). The one exception: `Open in Notes` (AC-7) always writes the opened note's id, even when it is the first note; that value is valid and kept.
- **AC-6**: The list is one `listbox` named `Notes` with a `group` per month labelled by its header, and one `option` per note (`aria-selected` on the selected one). Focus moves with roving tab index: `Tab` lands on the selected row, `↑` `↓` move to the previous or next note across months and select it (selection follows focus), `Home` and `End` go to the first and last note. `Enter` on a row selects it and moves focus to the title field. `Tab` order in the dialog follows the DOM: `⋯`, close, the list, title, body. Month headers carry the id `notes-month-<yyyy-MM>`.
- **AC-7**: The note popup's `⋯` menu (spec 0012 AC-16) gains `Open in Notes` (18 `text-edit` icon) above `Delete note`. Choosing it first closes the popup with the new close reason `'notes'` (no focus return to the grid), then calls `openNotes(id)`, which sets `panel` to `notes` and `note` to that note's id in one store write (one history replace, like any panel change). Focus lands on that note's row in the list, scrolled into view.
- **AC-8**: Opening Notes any other way (`?panel=notes` on load or reload, or back or forward to a history entry whose URL has `panel=notes`) focuses the selected row, scrolled into view; with no notes it focuses the dialog itself. Radix's own open focus is prevented (`onOpenAutoFocus`) and the body focuses the row after it mounts.
- **AC-9**: Closing Notes (`Escape`, the close button, a click on the veil) sets `panel` to null and `note` to null in one store write, and removes both from the URL with a replace. Back or forward also closes it when the entry it lands on has no `panel=notes` (panel changes replace history, spec 0005, so opening Notes adds no back step of its own). Focus then goes to the grid item of the note that was selected when Notes opened (`[data-item="<id>"]`, only if that element is connected and visible), else to `main`; a note deleted inside Notes therefore sends focus to `main`. While Notes is open app keys stay quiet (the `notes` scope, spec 0005 AC-9); the Stint bar's `anyScope` keys still work.
- **AC-10**: The `⋯` menu holds `Delete note` (`trash-can` icon) for the selected note. It computes the next selection before anything changes, calls `selectNote` with it, then removes the note with `deleteItem` (an edit flushed by the unmounting editor after that is a no op, since `updateNote` ignores an unknown id); the selection moves to the note that was below it in the list, else the one above (URL `note` updated with a replace, removed when that is the first note), and focus goes to that row. Deleting the last note leaves the empty state with focus on the dialog. With no notes `⋯` is disabled. Closing the menu without choosing returns focus to `⋯`.
- **AC-11**: With no notes at all, the list card shows `No notes yet` and the detail card shows `Make a note from the calendar: click the grid and pick Note.`, both in `foreground-tertiary`, centered.
- **AC-12**: A `note` value in the URL is kept only while `panel` is `notes` and only when it is 1 to 100 characters of letters, digits, `-`, `_` or `~`; otherwise it is removed with a history replace on load (spec 0005 AC-7 rule). A well formed `note` value that matches no note (deleted, or a stale link) shows the first note and is removed from the URL with a replace: `NotesView` owns this, an effect calling `selectNote(null)` when `resolveSelectedNote` reports `stale` (in Phase 1 the fixtures are in the store before the first render; when feature 28 loads items later, the effect must wait until they have loaded). A routine or event copy id (it holds a `:`) never matches, since notes do not repeat.
- **AC-13**: At a 768 wide window the dialog fits with the 240 list and a narrower detail, nothing overlaps or wraps out of its row; titles and dates truncate. Phones are feature 21 and get no special layout here.
- **AC-14**: Stories cover the Notes view on fixtures (`NotesView`, `NotesViewEmpty`, `NotesViewLongNote`, `NotesViewUntitled`, `NotesViewNarrow`) and App flow stories on `STORY_NOW`: open from a note popup, edit and see the grid change after close, select with the keyboard, delete through the last note, a stale `note` link. Play functions check AC-1 to AC-12, and every story passes the Storybook a11y check. Pure helpers have unit tests.

## Decision

**Chosen option**: Option 1: grow the existing Notes dialog to the Figma two pane frame, with the selected note in the view store and the URL.

The eager `NotesOverlay` frame from spec 0005 stays (Radix Dialog, `notes` scope, `PanelBoundary`, lazy body) and is resized and given a `⋯` menu; a new `src/features/notes-view/` feature supplies the lazy body (list plus detail), the eager `NotesMenu`, and the pure helpers; the view store gains a `note` value written to the URL; the note popup gains `Open in Notes`; edits reuse `updateNote` and `deleteItem` as they are.

**Implementation skills**: `tiptap` (`ueberdosis/tiptap`, `.claude/skills/tiptap/`, the shared `RichTextField` reused as is) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the Radix Dialog and Menu) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`, the eager frame with a lazy body) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`, keeping the list cheap to render) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

### Decisions this spec makes (each with its runner up)

- **Design source is Figma**, file `XdMqWjEsKmr3gcvzPFwuHX`, frame `Notes` (`2618:2602`, inside `Edit element` `2618:2435`; an older copy sits at `2611:13262`, ignore it). Read exact values with the Figma MCP at build time; Figma wins on sizes and colors, this spec wins on behavior. The empty state and the `Open in Notes` item have no frame: build them from `design.md`. Runner up: `design.md` alone (it has no two pane layout).
- **A modal dialog, not a side panel.** Figma draws it centered over a veil, 1108 wide, and spec 0005 already built it as a Radix Dialog holding the `notes` scope. Runner up: a non modal side panel like Plan and Stats (too narrow for two panes, and the grid stays clickable behind a note being edited).
- **The selected note lives in the view store and the URL (`note`).** Reload, back and a shared link keep the note you were on, and both the eager `⋯` menu and the lazy body read one value. Selection changes replace history (as panel changes already do), so back never steps through notes. Runner up: local state in the body (lost on reload, and the eager menu could not reach it).
- **Null means the first note.** The store holds `note: string | null`; null (and an id matching no note) shows the newest note, so the default is never written by the list and a stale link heals itself. `Open in Notes` writes the id it was given even when it is the first note (the popup cannot see the list order; the value is valid either way). Runner up: always write the resolved id (an extra history write on every open).
- **Opened from the note popup's `⋯` menu.** The popup has no Figma frame for a header button, the menu already exists and is where secondary actions live, and it needs no new icon in the manifest. Runner up: an expand icon button in the popup header (more visible, but a new icon and a fifth header control in 360 width).
- **No app wide key in Phase 1.** `N` is taken by the create menu (`createMenu.note`) and every bar key has a button; a key without a bar button would be undiscoverable. Runner up: `Shift+N` (listed in Follow-up).
- **Every note is listed, Plan notes included.** The scope says every note, and `selectNotes` with `noteDate` (spec 0004) already places a week note on its Monday and a month note on its 1st. Runner up: day notes only (Plan notes would vanish from the only all notes view).
- **The row label is the title, then the body.** Notes made from the grid often have only a body (the grid row shows both), so a title only label would leave many rows `untitled`. Runner up: the body's first line always, as the Figma placeholder text suggests (hides the title you chose).
- **No heart in the Notes view.** Figma draws none; the project stays settable from the note popup. Runner up: a heart beside `⋯` (one more control on a header Figma keeps to two).
- **No creating notes here in Phase 1.** A note needs a day and a time; Figma has no add control. Runner up: a `New note` row making a note on today at now (an undesigned control; listed in Follow-up).
- **A blank note is kept.** Spec 0012 made `''` titles and empty bodies valid, so emptying a note here does not delete it (the MVP rule is not carried over). Runner up: delete on empty (a note would vanish while you retype it).
- **Focus on close goes back to the note you came from.** Notes opened from a popup has no live trigger to return to (the popup is gone), so the overlay keeps the note selected at open in a ref and focuses its `[data-item]` if still connected and visible. Runner up: always `main` (you lose your place on the grid).
- **Selection follows focus in the list**, like a mail or notes app's message list, with the detail on a deferred copy of the selection so holding an arrow key never waits on the editor. Runner up: arrows move focus only and `Enter` or a click selects (fewer editor remounts, one more key per note).
- **`MoreMenu` moves to `src/ui/`.** The Notes header needs the same `⋯` button as the popups, and a feature may not import another feature's internals. Runner up: a second copy in the feature (two `⋯` buttons that drift).

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (Figma `Notes`, `2618:2602`): the dialog is 1108 by 660 with padding 7 and gap 6. Header 36 tall: the 18 icon at 10, `Notes` beside it, `⋯` and close (38 by 36 hit areas) at the right with gap 6. Body row: list card 240 wide (`border`, radius 12, rows inset 1), month headers 38 tall with text at 10, note rows 57 tall with two 17 tall lines at 10 and 29, a hairline between rows; detail card fills the rest (`border`, radius 12) with the title at 33 left and 25 top and the body 24 below the title, text 13 (Figma `2618:2640`, `2618:2641`). Exact values from the Figma MCP at build time.

**Data model sketch**: no change to the item model. Reads `NoteItem` (`id`, `title`, `body`, `placement`, `startMin`, `order`) through `useNotes()`; writes `title` and `body` through `updateNote`, removes through `deleteItem`. Fixtures: add one named scenario `notesArchive` in `fixtures/scenarios.ts` (existing scenarios and their story counts stay as they are): the default fixture plus day notes across three months before `now` (at least 12 notes), a note with a blank title and a body, a note with both blank, a long note (about 40 paragraphs), a week Plan note and a month Plan note. `checkFixture` needs nothing new. No migration (Phase 1 stores nothing).

**View state** (spec 0005's view store, extended):

| Field | Type | Rule |
|---|---|---|
| `note` | `string \| null` | default `null` (the first note); kept only while `panel` is `notes`; `closePanel`, `togglePanel` and `openPanel` of another panel reset it to `null` |

URL: `note` is written after `panel` when not null and `panel` is `notes`; parsed per AC-12, and `parseUrlState` returns `note: null` whenever `panel` is not `notes` (listing `'note'` in `invalid` when the URL had one). In `url-sync.ts`, `pick` carries `note`, the subscriber's guard gains `noteChanged`, and a change of `note` without a view or range move is a replace, like a panel change. Back and forward read `note` like the other keys.

**State transitions**: `panel: null → notes` (with `note` from the opener, or from the URL); `note: any → id` (select); `note: id → next id or null` (delete); `panel: notes → null` clears `note`.

**API surface** (client only, no network):

| Name | Kind | Inputs | Output | Where used | Notes |
|---|---|---|---|---|---|
| `openNotes(noteId)` | view action (new, `src/app/view/hooks.ts`) | `noteId: string \| null` | | note popup | sets `panel: 'notes'` and `note` in one store write |
| `selectNote(noteId)` | view action (new) | `noteId: string \| null` | | Notes list, delete | no op unless `panel` is `notes` |
| `useSelectedNoteId()` | hook (new) | | `string \| null` | `NotesView`, `NotesMenu` | the raw store value |
| `parseUrlState`, `toSearch`, `sameViewState` | pure (changed) | search, state | adds `note`; `InvalidKey` gains `'note'` | url sync | AC-12 |
| `startUrlSync` | edge (changed, `url-sync.ts`) | | | `main.tsx` | `pick` and the change guard include `note`; replace, never push, for a `note` only change |
| `groupNotesByMonth(notes)` | pure (new, `src/features/notes-view/notes-list.ts`) | `readonly NoteItem[]` | `readonly { month: 'yyyy-MM', label: string, notes: readonly NoteItem[] }[]` | list | keeps input order |
| `noteRowLabel(note)` | pure (new) | `NoteItem` | `{ text: string, untitled: boolean }` | list | title, else `richTextToPlain(body)`, else `untitled` |
| `noteDateLine(note)` | pure (new) | `NoteItem` | `string` | list | AC-2 formats, `date-fns` |
| `resolveSelectedNote(notes, id)` | pure (new) | notes, `string \| null` | `{ note: NoteItem \| undefined, stale: boolean }` | `NotesView`, `NotesMenu` | `stale` when `id` matches none |
| `selectionAfterDelete(notes, id)` | pure (new) | notes, deleted id | `string \| null` | `NotesMenu` | the next below, else above, else null; null also when that is the first note |
| `NotesView` | lazy body (new, default export, `src/features/notes-view/NotesView.tsx`) | | | `NotesOverlay` | list, detail, empty state, focus on open |
| `NotesMenu` | component (new, eager, from the feature index) | | | `NotesOverlay` header | `⋯` with `Delete note` |
| `MoreMenu` | component (moved to `src/ui/MoreMenu.tsx`, gains `disabled`) | `children`, `disabled?` | | popups, `NotesMenu` | item popup imports updated |
| `NotePopup` | component (changed) | | | `ItemPopup` | adds `Open in Notes`: `onClose('notes')`, then `openNotes(note.id)` |
| `PopupBodyProps.onClose`, `ItemCloseReason`, the focus return switch in the item popup host | types and switch (changed) | | | item popup | gain `'notes'`; the switch returns no focus target for it, keeping its `never` check |
| `NotesOverlay` | component (changed) | | | `AppShell` | Figma size, header `NotesMenu`; a `useRef` set when `panel` becomes `notes` holds the selected note id at that moment (resolved to the first note when `note` is null), cleared after close; `onOpenAutoFocus` prevented; focus on close per AC-9 |
| `updateNote`, `deleteItem` | store actions (unchanged) | | | detail, `NotesMenu` | |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| list | the notes and their order | `useNotes()` (`selectNotes`: newest `noteDate`, then later `startMin`, `order`, `id`) |
| list | month of a note | `noteDate(note)` (spec 0004), first 7 characters |
| list | month header text | `format(parseISO(month + '-01'), 'MMM yyyy')`, `en-US` |
| list | row label | `note.title` when it has non space text, else `richTextToPlain(note.body)` when not empty, else `untitled` |
| list | date line | day note: `format(date, 'EEE d')`; week Plan note: its Monday `placement.key` to `addDays(monday, 6)` (`MMM d – d`, both months when they differ: `Dec 28 – Jan 3`); month Plan note: `format(key + '-01', 'MMMM')` |
| list | which row is selected | `resolveSelectedNote(notes, useSelectedNoteId())`; the detail shows `useDeferredValue` of it |
| list | month group label id | `notes-month-<yyyy-MM>` |
| detail | title, body | the selected `note.title`, `note.body` |
| edit | saved title, body | the field's value → `updateNote(id, { title })` or `{ body }` |
| delete | the next selection | `selectionAfterDelete(notes, id)` over the list before delete |
| open from popup | which note | the popup's `note.id` → `openNotes(id)` |
| close | where focus returns | the note id the overlay stored in a ref when `panel` became `notes` (the resolved selection at that moment) |
| URL | `note` | the view store `note` via `toSearch` |

**Key invariants**:
- The Notes view never holds its own copy of a note; it reads the store and writes through `updateNote` and `deleteItem`, so the grid and the list cannot disagree.
- `note` in the store is null whenever `panel` is not `notes`.
- Exactly one TipTap editor is mounted in the Notes view, for the selected note, keyed by its id.
- Selecting never writes a new history entry.
- Pure helpers never mutate their input and never read the clock.

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. The `note` URL value is matched against ids and never rendered; titles render as text and bodies go through TipTap's schema (spec 0010), never raw HTML.

**Configuration required**: none.

**Critical test scenarios**:
- Happy path: open a note's popup, `⋯`, `Open in Notes`: the dialog shows that note selected and focused; rename it and add a line; close: focus is on that grid note, which shows the new title and line, verifies **AC-1**, **AC-3**, **AC-4**, **AC-7**, **AC-9**
- Grouping: `notesArchive` shows month headers newest first, a week Plan note under its Monday's month with `Week · …`, a blank title row showing its body, a fully blank row showing `untitled`, verifies **AC-2**
- Keyboard: `Tab` to the list, `↓` across a month boundary, `End`, `Home`, `Enter` focuses the title, `Enter` again lands at the end of the body; the history length never grows while selecting, verifies **AC-3**, **AC-5**, **AC-6**
- Delete: delete the middle note (next below selected), the last in the list (the one above), then every note (empty state, `⋯` disabled), the note's editor flushing a last edit after delete changes nothing, verifies **AC-10**, **AC-11**
- Failure case: load `?panel=notes&note=gone`, `?note=x` without `panel`, and `?panel=notes&note=a%20b`: the first note shows and the bad `note` leaves the URL by replace, verifies **AC-12**
- History: press `M` (a push), open a note's popup, `Open in Notes` (a replace of that entry), press back: Notes closes on the week view; press forward: the entry has `panel=notes&note=<id>`, so Notes opens on that note with its row focused, verifies **AC-8**, **AC-9**
- Open from a popup: in an App story, `Open in Notes` from a note popup on the month day popover: no popup left, focus on the note's row, no outside close race, verifies **AC-7**
- Layering: with Notes open press `S`, `W`, `K` (nothing), `⌘P` with a running Stint (pauses), `Escape` in the `⋯` menu (only the menu closes), verifies **AC-9**
- Purity (unit): `groupNotesByMonth`, `noteRowLabel`, `noteDateLine` (week across a year end), `resolveSelectedNote`, `selectionAfterDelete`, the `note` URL parse and write, frozen inputs, verifies **AC-2**, **AC-5**, **AC-10**, **AC-12**
- Auth/permission: not applicable (single user, no server in Phase 1).

## Build plan

Facade: everything on fixtures, nothing persisted; the order builds the pure parts first so the screen is thin.

1. [x] **Pure helpers and the fixture.** `src/features/notes-view/notes-list.ts` with `groupNotesByMonth`, `noteRowLabel`, `noteDateLine`, `resolveSelectedNote`, `selectionAfterDelete` and their unit tests; the `notesArchive` scenario, satisfies **AC-2**, **AC-10**, **AC-12**
2. [x] **View store and URL.** `note` in the view store, `openNotes`, `selectNote`, `useSelectedNoteId`, the reset rules in `openPanel`, `togglePanel`, `closePanel`; `note` in `parseUrlState`, `toSearch`, `sameViewState` and url sync, with unit tests, satisfies **AC-5**, **AC-9**, **AC-12**
3. [x] **Move `MoreMenu` to `src/ui/`** with a `disabled` prop; update the item popup imports, satisfies **AC-10**
4. [x] **The dialog frame.** Resize `NotesOverlay` to the Figma frame, add the 18 icon, `NotesMenu` in the header, remember the opening note id, focus on close per AC-9; replace the `NotesBodyStub` lazy target with `NotesView` and delete the stub, satisfies **AC-1**, **AC-9**
5. [x] **The list.** Month groups, rows, the selected look, roving focus and keys, focus on open, scroll into view, satisfies **AC-2**, **AC-5**, **AC-6**, **AC-8**, **AC-13**
6. [x] **The detail and the empty state.** Title field and `RichTextField` keyed by note id, saving through `updateNote`; stale id healing; the empty state, satisfies **AC-3**, **AC-4**, **AC-11**, **AC-12**
7. [x] **Delete.** `NotesMenu` with `Delete note`, the next selection and focus, disabled with no notes, satisfies **AC-10**
8. [x] **Open from the note popup.** `Open in Notes` in `NotePopup`, the `'notes'` close reason that skips focus return, satisfies **AC-7**
9. [x] **Stories and docs.** The AC-14 stories with play functions and a11y; a `## Notes view` line in `design.md` (dialog size, list card, row look), satisfies **AC-14**, **AC-1**

## Consequences

**Positive**:
- Notes get a real home, and a long note is finally comfortable to write.
- One store, one action: the grid, the popup and the Notes view can never show different text.
- The URL keeps the open note, so reload and back behave like the rest of the shell.

**Negative / tradeoffs**:
- The view store and URL grow a fourth value with its own validity rule, tied to `panel`.
- The whole list renders at once; fine for fixtures and a few hundred notes, but feature 27 may need paging or a virtual list if users keep thousands.
- The modal hides the grid while you write, so you cannot drag a note to another day from here.
- No way to make a note from the Notes view yet.

**Neutral**:
- `MoreMenu` moves to `src/ui/`; the item popup's imports change.
- `NotesBodyStub` is deleted; spec 0005's lazy target becomes the feature's `NotesView`.
- A new `src/features/notes-view/AGENTS.md` is due from `/sync`.

## Follow-up

- [ ] A key to open Notes (`Shift+N` is free) once the bar or the avatar menu has a visible Notes entry to teach it
- [ ] A `New note` control in the Notes view (needs a design and a rule for its day and time)
- [ ] Search in the Notes view when users have many notes (feature 27 or later)
- [ ] Paging or a virtual list for the Notes list once real data arrives (feature 27)
- [ ] Phone layout of the Notes view (feature 21)
