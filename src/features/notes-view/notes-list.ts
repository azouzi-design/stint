import { addDays, format, parseISO } from 'date-fns'
import { noteDate, type NoteItem } from '@/data'
import { richTextToPlain } from '@/lib/rich-text'

export interface MonthGroup {
  /** `yyyy-MM`. */
  readonly month: string
  readonly label: string
  readonly notes: readonly NoteItem[]
}

/** Notes under one group per calendar month of their day, in the order given. */
export function groupNotesByMonth(notes: readonly NoteItem[]): readonly MonthGroup[] {
  const months = [...new Set(notes.map((note) => noteDate(note).slice(0, 7)))]
  return months.map((month) => ({
    month,
    label: format(parseISO(`${month}-01`), 'MMM yyyy'),
    notes: notes.filter((note) => noteDate(note).startsWith(month)),
  }))
}

/** A row's first line: the title, else the body as plain text, else `untitled`. */
export function noteRowLabel(note: NoteItem): { readonly text: string; readonly untitled: boolean } {
  if (note.title.trim() !== '') return { text: note.title, untitled: false }
  const body = richTextToPlain(note.body)
  return body === '' ? { text: 'untitled', untitled: true } : { text: body, untitled: false }
}

function weekLine(monday: string): string {
  const from = parseISO(monday)
  const to = addDays(from, 6)
  const end = format(to, from.getMonth() === to.getMonth() ? 'd' : 'MMM d')
  return `Week · ${format(from, 'MMM d')} – ${end}`
}

/** A row's second line: the day, or the week or month of a Plan note. */
export function noteDateLine(note: NoteItem): string {
  const { placement } = note
  switch (placement.kind) {
    case 'day':
      return format(parseISO(placement.date), 'EEE d')
    case 'plan':
      return placement.scope === 'week'
        ? weekLine(placement.key)
        : `Month · ${format(parseISO(`${placement.key}-01`), 'MMMM')}`
    default: {
      const unreachable: never = placement
      return unreachable
    }
  }
}

/** The note to show for a selected id: that one, else the first; `stale` when the id matches none. */
export function resolveSelectedNote(
  notes: readonly NoteItem[],
  id: string | null,
): { readonly note: NoteItem | undefined; readonly stale: boolean } {
  const found = id === null ? undefined : notes.find((note) => note.id === id)
  return { note: found ?? notes[0], stale: id !== null && found === undefined }
}

/** The selection once `id` is deleted: the note below, else above; null when that is the first note or none is left. */
export function selectionAfterDelete(notes: readonly NoteItem[], id: string): string | null {
  const index = notes.findIndex((note) => note.id === id)
  if (index === -1) return null
  const rest = notes.filter((note) => note.id !== id)
  const next = Math.min(index, rest.length - 1)
  return next <= 0 ? null : (rest[next]?.id ?? null)
}
