import { useDeferredValue, useEffect, useRef } from 'react'
import { selectNote, useSelectedNoteId } from '@/app'
import { useNotes } from '@/data'
import { focusNoteRow } from './dom'
import { NoteDetail } from './NoteDetail'
import { NotesList } from './NotesList'
import { resolveSelectedNote } from './notes-list'

const CARD = 'rounded-12 border border-border shadow-sm'

/** The body of the Notes dialog: the list on the left, the selected note on the right. A default export, for React.lazy. */
export default function NotesView() {
  const notes = useNotes()
  const { note: selected, stale } = resolveSelectedNote(notes, useSelectedNoteId())
  // Holding an arrow key never waits on the editor.
  const deferredId = useDeferredValue(selected?.id)
  const shown = notes.find((note) => note.id === deferredId) ?? selected
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (stale) selectNote(null)
  }, [stale])

  // Once, as the body arrives: the selected row takes focus.
  const openedOn = useRef(selected?.id)
  useEffect(() => focusNoteRow(openedOn.current), [])

  if (selected === undefined || shown === undefined) {
    return (
      <>
        <div className={`${CARD} flex w-240 shrink-0 items-center justify-center p-16 text-center text-13 text-foreground-tertiary`}>
          No notes yet
        </div>
        <div className={`${CARD} flex min-w-0 flex-1 items-center justify-center p-16 text-center text-13 text-foreground-tertiary`}>
          Make a note from the calendar: click the grid and pick Note.
        </div>
      </>
    )
  }

  return (
    <>
      <div className={`${CARD} max-h-full w-240 shrink-0 self-start overflow-y-auto`}>
        <NotesList notes={notes} selectedId={selected.id} onSelect={selectNote} onEnter={() => titleRef.current?.focus()} />
      </div>
      <div className={`${CARD} min-w-0 flex-1 overflow-y-auto`}>
        <NoteDetail note={shown} titleRef={titleRef} />
      </div>
    </>
  )
}
