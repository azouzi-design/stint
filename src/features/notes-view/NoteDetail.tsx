import { useRef, type Ref } from 'react'
import { updateNote, type NoteItem } from '@/data'
import { TEXT_MAX } from '@/lib/text'
import type { RichTextHandle } from '@/ui/RichTextEditor'
import { RichTextField } from '@/ui/RichTextField'

export type NoteDetailProps = {
  readonly note: NoteItem
  readonly titleRef: Ref<HTMLInputElement>
}

/** The selected note's title and body, saved as typed. Only the editor is remounted when the note changes. */
export function NoteDetail({ note, titleRef }: NoteDetailProps) {
  const body = useRef<RichTextHandle>(null)

  return (
    <div className="flex flex-col gap-14 px-22 py-24">
      <input
        ref={titleRef}
        type="text"
        aria-label="Title"
        autoComplete="off"
        maxLength={TEXT_MAX}
        placeholder="Name this note"
        value={note.title}
        onChange={(event) => updateNote(note.id, { title: event.target.value })}
        onKeyDown={(event) => {
          // An Enter that confirms an input method choice stays in the field.
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          body.current?.focusEnd()
        }}
        className="w-full min-w-0 truncate rounded-4 bg-transparent px-10 text-14 font-semibold outline-hidden placeholder:text-icon focus-visible:shadow-focus"
      />
      <RichTextField
        key={note.id}
        ref={body}
        aria-label="Note"
        placeholder="Write a note"
        value={note.body}
        onChange={(next) => updateNote(note.id, { body: next })}
        className="max-h-none overflow-visible rounded-8 border-0 shadow-none"
      />
    </div>
  )
}
