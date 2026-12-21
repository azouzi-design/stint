/** Marks the Notes dialog, where focus goes when there is no row to hold it. */
export const NOTES_DIALOG_ATTR = 'data-notes-dialog'

const row = (id: string) => document.querySelector<HTMLElement>(`[data-note-row="${CSS.escape(id)}"]`)

/** Focuses a note's row and scrolls it into view; with no such row, focuses the dialog. */
export function focusNoteRow(id: string | undefined): void {
  const target = id === undefined ? null : row(id)
  if (target === null) {
    document.querySelector<HTMLElement>(`[${NOTES_DIALOG_ATTR}]`)?.focus()
    return
  }
  target.focus()
  target.scrollIntoView({ block: 'nearest' })
}
