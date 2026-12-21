# Notes view

The body of the Notes dialog: every note grouped by month on the left, the selected one open on the right. Spec: [0014](../../../docs/specs/0014-notes-view/index.md).

## Files

- `NotesView.tsx`: the lazy body (a default export, for `React.lazy`): list, detail, empty state, focus on open.
- `NotesList.tsx`, `NoteDetail.tsx`: the listbox of rows, and the title field with the body editor.
- `NotesMenu.tsx`: the header `⋯` with `Delete note`.
- `notes-list.ts`: pure month grouping, row text and the next selection. `dom.ts`: row and dialog focus.
- The dialog frame and focus on close are in `src/app/shell/NotesOverlay.tsx`. The selected note is `note` in the view store and the URL (`openNotes`, `selectNote`, `useSelectedNoteId` in `src/app/view/`).

## Rules

- `index.ts` leaves `NotesView` out on purpose: the overlay imports it straight from its file so it loads lazily. Do not copy that import for anything else.
- The selected note is `resolveSelectedNote`: null or an unknown id shows the first note, and `NotesView` clears an unknown id from the URL.
- Selecting the first note from the list stores null. Selecting never adds a history entry.
- One editor is mounted, keyed by the note id. There is no own copy of a note: edits go through `updateNote`, deletes through `deleteItem`.
- Delete picks the next selection and calls `selectNote` before `deleteItem`, then focuses the row once the menu has closed.
- List keys: `↑` `↓` `Home` `End` move and select; `Enter` also focuses the title.
- To see many notes in a story, use the `notesArchive` scenario.

_Drafted by /sync from the introducing change, worth a quick human pass._
