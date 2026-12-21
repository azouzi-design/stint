import { deleteItem, updateProcess, type ProcessItem } from '@/data'
import { Bell2Icon } from '@/ui/icons/Bell2Icon'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { CircleCheckIcon } from '@/ui/icons/CircleCheckIcon'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { LoaderIcon } from '@/ui/icons/LoaderIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { MenuCheckboxItem, MenuItem } from '@/ui/Menu'
import { PopupShell } from '@/ui/PopupShell'
import { Slider } from '@/ui/Slider'
import { MoreMenu } from '@/ui/MoreMenu'
import type { PopupBodyProps } from '../popup-props'
import { ROW_CHECK } from '../shared'
import { TitleInput } from '../TitleInput'
import { useRefocusTitle } from '../useRefocusTitle'

export type ProcessPopupProps = PopupBodyProps & { readonly process: ProcessItem }

/** The process popup (Figma `overlay-process`): rename it and drag how far along it is. */
export function ProcessPopup({ process, open, getAnchor, focusTitle, onClose, onPressOutside, returnFocus }: ProcessPopupProps) {
  const titleRef = useRefocusTitle(focusTitle)
  const name = process.text.trim() === '' ? 'untitled' : process.text
  const percent = `${process.progress}%`

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      width="sm"
      getAnchor={getAnchor}
      keepOpenOnItem={process.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={process.progress >= 100 ? <CircleCheckIcon /> : <LoaderIcon />}
      title={`Process, ${name}`}
      titleField={
        <TitleInput
          ref={titleRef}
          aria-label="Process"
          placeholder="Name this process"
          value={process.text}
          onChange={(text) => updateProcess(process.id, { text })}
        />
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <MoreMenu>
          <MenuCheckboxItem
            icon={<Bell2Icon />}
            checkIcon={<Checkmark1Icon />}
            checked={process.remind}
            onCheckedChange={(remind) => updateProcess(process.id, { remind })}
          >
            Remind me
          </MenuCheckboxItem>
          <MenuItem
            icon={<TrashCanIcon />}
            onSelect={() => {
              onClose('delete')
              deleteItem(process.id)
            }}
          >
            Delete process
          </MenuItem>
        </MoreMenu>
      }
    >
      <div className="flex h-41 shrink-0 items-center gap-4 px-4">
        <Slider
          aria-label="Progress"
          aria-valuetext={percent}
          value={process.progress}
          onValueChange={(progress) => updateProcess(process.id, { progress })}
          className="flex-1"
        />
        <span aria-hidden className="w-40 shrink-0 text-right text-13 tabular-nums">
          {percent}
        </span>
      </div>
    </PopupShell>
  )
}
