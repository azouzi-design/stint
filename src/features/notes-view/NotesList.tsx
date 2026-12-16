import type { KeyboardEvent } from 'react'
import type { NoteItem } from '@/data'
import { cn } from '@/lib/utils'
import { focusNoteRow } from './dom'
import { groupNotesByMonth, noteDateLine, noteRowLabel } from './notes-list'

export type NotesListProps = {
  readonly notes: readonly NoteItem[]
  readonly selectedId: string
  /** Called with null for the first note, which the URL never names. */
  readonly onSelect: (id: string | null) => void
  /** `Enter` on a row. */
  readonly onEnter: () => void
}

/** Where an arrow, Home or End key moves to from `index`; undefined for any other key. */
function targetIndex(key: string, index: number, count: number): number | undefined {
  switch (key) {
    case 'ArrowUp':
      return Math.max(index - 1, 0)
    case 'ArrowDown':
      return Math.min(index + 1, count - 1)
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return undefined
  }
}

/** Every note under its month, one tab stop, the selection following focus. */
export function NotesList({ notes, selectedId, onSelect, onEnter }: NotesListProps) {
  const select = (index: number) => {
    const note = notes[index]
    if (note === undefined) return
    onSelect(index === 0 ? null : note.id)
    focusNoteRow(note.id)
  }

  const handleKey = (event: KeyboardEvent, index: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = targetIndex(event.key, index, notes.length)
    if (next !== undefined) {
      event.preventDefault()
      if (next !== index) select(next)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(index)
      if (event.key === 'Enter') onEnter()
    }
  }

  const groups = groupNotesByMonth(notes)
  const lastId = notes.at(-1)?.id

  return (
    <div role="listbox" aria-label="Notes">
      {groups.map((group) => (
        <div key={group.month} role="group" aria-labelledby={`notes-month-${group.month}`}>
          <div
            id={`notes-month-${group.month}`}
            role="presentation"
            className="flex h-38 items-center border-b border-border px-10 text-13 font-semibold text-foreground-tertiary"
          >
            {group.label}
          </div>
          {group.notes.map((note) => {
            const selected = note.id === selectedId
            const label = noteRowLabel(note)
            const index = notes.indexOf(note)
            return (
              <div
                key={note.id}
                role="option"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                data-note-row={note.id}
                onClick={() => select(index)}
                onKeyDown={(event) => handleKey(event, index)}
                className={cn(
                  'flex h-57 cursor-default flex-col justify-center gap-2 border-border px-10 text-13 outline-hidden select-none',
                  'focus-visible:inset-ring-2 focus-visible:inset-ring-ring',
                  note.id !== lastId && 'border-b',
                  selected && 'bg-muted',
                )}
              >
                <span
                  className={cn(
                    'truncate font-semibold',
                    label.untitled
                      ? 'text-foreground-tertiary'
                      : selected
                        ? 'text-foreground'
                        : 'text-foreground-secondary',
                  )}
                >
                  {label.text}
                </span>
                <span className="truncate text-foreground-tertiary">{noteDateLine(note)}</span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
