import { openNotes } from '@/app'
import { deleteItem, updateNote, type NoteItem, type NotePatch } from '@/data'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { TextEditIcon } from '@/ui/icons/TextEditIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { MenuItem } from '@/ui/Menu'
import { PopupShell } from '@/ui/PopupShell'
import { RichTextField } from '@/ui/RichTextField'
import { MoreMenu } from '@/ui/MoreMenu'
import type { PopupBodyProps } from '../popup-props'
import { ProjectHeart } from '../ProjectHeart'
import { ROW_CHECK } from '../shared'
import { TitleInput } from '../TitleInput'
import { useRefocusTitle } from '../useRefocusTitle'

export type NotePopupProps = PopupBodyProps & { readonly note: NoteItem }

/** The note popup: a title, its project and the body, built from the event popup's parts. */
export function NotePopup({ note, open, getAnchor, focusTitle, onClose, onPressOutside, returnFocus }: NotePopupProps) {
  const titleRef = useRefocusTitle(focusTitle)
  const save = (patch: NotePatch) => updateNote(note.id, patch)
  const name = note.title.trim() === '' ? 'untitled' : note.title

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      getAnchor={getAnchor}
      keepOpenOnItem={note.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={<TextEditIcon />}
      title={`Note, ${name}`}
      titleField={
        <TitleInput
          ref={titleRef}
          aria-label="Title"
          placeholder="Name this note"
          value={note.title}
          onChange={(title) => save({ title })}
        />
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <>
          <ProjectHeart projectId={note.projectId} onChange={(projectId) => save({ projectId })} />
          <MoreMenu>
            <MenuItem
              icon={<TextEditIcon />}
              onSelect={() => {
                onClose('notes')
                openNotes(note.id)
              }}
            >
              Open in Notes
            </MenuItem>
            <MenuItem
              icon={<TrashCanIcon />}
              onSelect={() => {
                onClose('delete')
                deleteItem(note.id)
              }}
            >
              Delete note
            </MenuItem>
          </MoreMenu>
        </>
      }
    >
      <RichTextField
        key={note.id}
        aria-label="Note"
        placeholder="Write a note"
        value={note.body}
        onChange={(body) => save({ body })}
      />
    </PopupShell>
  )
}
