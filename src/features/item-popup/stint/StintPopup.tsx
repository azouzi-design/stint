import { deleteItem, updateStint, useStintTaskCounts, type StintItem, type StintPatch } from '@/data'
import { stintFacts } from '@/lib/calendar-item'
import { IconButton } from '@/ui/IconButton'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { DotGrid1x3HorizontalIcon } from '@/ui/icons/DotGrid1x3HorizontalIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/ui/Menu'
import { PopupShell, type PopupCloseReason } from '@/ui/PopupShell'
import { RichTextField } from '@/ui/RichTextField'
import { StintMark } from '@/ui/StintMark'
import { ProjectHeart } from '../ProjectHeart'
import { ROW_CHECK } from '../shared'
import { useRefocusTitle } from '../useRefocusTitle'
import { LiveStintFacts } from './LiveStintFacts'
import { StintFactsRow } from './StintFactsRow'
import { StintTaskList } from './StintTaskList'

export type StintPopupProps = {
  readonly stint: StintItem
  readonly open: boolean
  readonly getAnchor: () => HTMLElement | null
  /** Goes up to move focus back into the title. */
  readonly focusTitle: number
  readonly onClose: (reason: PopupCloseReason | 'delete') => void
  readonly onPressOutside?: () => void
  readonly returnFocus?: () => HTMLElement | null
}

/** The most a Stint name holds. */
const TITLE_MAX = 80

/** The Stint popup (Figma `overlay-stint`): every control saves as it changes. */
export function StintPopup({
  stint,
  open,
  getAnchor,
  focusTitle,
  onClose,
  onPressOutside,
  returnFocus,
}: StintPopupProps) {
  const titleRef = useRefocusTitle(focusTitle)
  const counts = useStintTaskCounts().get(stint.id)
  const save = (patch: StintPatch) => updateStint(stint.id, patch)
  const title = stint.title ?? ''

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      getAnchor={getAnchor}
      keepOpenOnItem={stint.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={<StintMark size={20} />}
      iconClassName="size-20 text-foreground"
      title={title.trim() === '' ? 'untitled' : title}
      titleField={
        <input
          ref={titleRef}
          data-title=""
          type="text"
          aria-label="Title"
          autoComplete="off"
          maxLength={TITLE_MAX}
          placeholder="Name this Stint"
          value={title}
          onChange={(change) => save({ title: change.target.value })}
          className="min-w-0 flex-1 truncate rounded-4 bg-transparent text-14 font-semibold outline-hidden placeholder:text-icon focus-visible:shadow-focus"
        />
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <>
          <ProjectHeart projectId={stint.projectId} onChange={(projectId) => save({ projectId })} />
          <Menu>
            <MenuTrigger asChild>
              <IconButton
                aria-label="More actions"
                className="text-foreground-secondary"
                icon={<DotGrid1x3HorizontalIcon />}
              />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem
                icon={<TrashCanIcon />}
                // The live Stint ends from the Stint bar, never from here (the clock would point at nothing).
                disabled={stint.status !== 'finished'}
                onSelect={() => {
                  onClose('delete')
                  deleteItem(stint.id)
                }}
              >
                Delete Stint
              </MenuItem>
            </MenuContent>
          </Menu>
        </>
      }
    >
      <StintTaskList stint={stint} />
      <RichTextField
        key={stint.id}
        aria-label="Notes"
        placeholder="Add notes"
        value={stint.notes}
        onChange={(notes) => save({ notes })}
      />
      {stint.status === 'finished' ? (
        <StintFactsRow stint={stint} facts={stintFacts(stint, counts)} />
      ) : (
        <LiveStintFacts stint={stint} counts={counts} />
      )}
    </PopupShell>
  )
}
