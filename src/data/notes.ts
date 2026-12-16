import { richText, richTextToPlain } from '@/lib/rich-text'
import type { NoteItem, RichText } from './types'

/** The fields a note edit may change. */
export type NotePatch = Partial<Pick<NoteItem, 'title' | 'body' | 'projectId'>>

/** A body with no text saves as an empty document. */
function savedBody(current: RichText, next: RichText): RichText {
  if (richTextToPlain(next) !== '') return next
  return richTextToPlain(current) === '' ? current : richText('')
}

/** A note with a patch applied, the title kept as typed; the same object when nothing changes. */
export function applyNotePatch(note: NoteItem, patch: NotePatch): NoteItem {
  const { title = note.title, projectId = note.projectId } = patch
  const body = patch.body === undefined ? note.body : savedBody(note.body, patch.body)
  return title === note.title && projectId === note.projectId && body === note.body
    ? note
    : { ...note, title, body, projectId }
}
