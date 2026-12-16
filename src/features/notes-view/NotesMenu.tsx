import { useRef } from 'react'
import { selectNote, useSelectedNoteId } from '@/app'
import { deleteItem, useNotes } from '@/data'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { MenuItem } from '@/ui/Menu'
import { MoreMenu } from '@/ui/MoreMenu'
import { focusNoteRow } from './dom'
import { resolveSelectedNote, selectionAfterDelete } from './notes-list'

/** The `⋯` button of the Notes header: delete the selected note. */
export function NotesMenu() {
  const notes = useNotes()
  const { note } = resolveSelectedNote(notes, useSelectedNoteId())
  // Set by a delete: the row (or, with none left, the dialog) to focus once the menu has closed.
  const focusNext = useRef<{ readonly id: string | undefined } | null>(null)

  return (
    <MoreMenu
      variant="ghost"
      className="w-38"
      disabled={note === undefined}
      onCloseAutoFocus={(event) => {
        const next = focusNext.current
        if (next === null) return
        focusNext.current = null
        event.preventDefault()
        focusNoteRow(next.id)
      }}
    >
      <MenuItem
        icon={<TrashCanIcon />}
        onSelect={() => {
          if (note === undefined) return
          const next = selectionAfterDelete(notes, note.id)
          focusNext.current = { id: next ?? notes.find((other) => other.id !== note.id)?.id }
          selectNote(next)
          deleteItem(note.id)
        }}
      >
        Delete note
      </MenuItem>
    </MoreMenu>
  )
}
