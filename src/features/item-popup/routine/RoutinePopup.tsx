import {
  removeRoutineDay,
  setRoutineDone,
  stopRoutineAfter,
  updateRoutine,
  useRoutineRule,
  type RepeatKind,
  type RoutineItem,
} from '@/data'
import { ArrowsRepeatIcon } from '@/ui/icons/ArrowsRepeatIcon'
import { Bell2Icon } from '@/ui/icons/Bell2Icon'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { MenuCheckboxItem, MenuItem } from '@/ui/Menu'
import { PopupShell } from '@/ui/PopupShell'
import { SegmentedControl, type SegmentedItem } from '@/ui/SegmentedControl'
import { TaskCheckbox } from '@/ui/TaskCheckbox'
import { MoreMenu } from '@/ui/MoreMenu'
import type { PopupBodyProps } from '../popup-props'
import { ROW_CHECK } from '../shared'
import { TitleInput } from '../TitleInput'
import { useRefocusTitle } from '../useRefocusTitle'

export type RoutinePopupProps = PopupBodyProps & {
  /** The opened copy: edits apply to it and every later one. */
  readonly copy: RoutineItem
}

const REPEATS: ReadonlyArray<SegmentedItem<RepeatKind>> = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

/** The routine popup (Figma `overlay-routine`): check this day off, rename it and pick how often it repeats. */
export function RoutinePopup({ copy, open, getAnchor, focusTitle, onClose, onPressOutside, returnFocus }: RoutinePopupProps) {
  const titleRef = useRefocusTitle(focusTitle)
  const rule = useRoutineRule(copy.ruleId)
  const name = copy.text.trim() === '' ? 'untitled' : copy.text

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      width="sm"
      getAnchor={getAnchor}
      keepOpenOnItem={copy.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={null}
      iconControl={
        <TaskCheckbox
          aria-label="Done"
          size={18}
          checked={copy.done}
          onCheckedChange={(done) => setRoutineDone(copy.id, done)}
        />
      }
      title={`Routine, ${name}`}
      titleField={
        <TitleInput
          ref={titleRef}
          aria-label="Routine"
          placeholder="Name this routine"
          value={copy.text}
          onChange={(text) => updateRoutine(copy.id, { text })}
        />
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <MoreMenu>
          <MenuCheckboxItem
            icon={<Bell2Icon />}
            checkIcon={<Checkmark1Icon />}
            checked={copy.remind}
            onCheckedChange={(remind) => updateRoutine(copy.id, { remind })}
          >
            Remind me
          </MenuCheckboxItem>
          <MenuItem
            icon={<ArrowsRepeatIcon />}
            disabled={rule?.endDate === copy.ruleDate}
            onSelect={() => stopRoutineAfter(copy.id)}
          >
            Stop repeating
          </MenuItem>
          <MenuItem
            icon={<TrashCanIcon />}
            onSelect={() => {
              onClose('delete')
              removeRoutineDay(copy.id)
            }}
          >
            Remove this day
          </MenuItem>
        </MoreMenu>
      }
    >
      <SegmentedControl
        aria-label="Repeats"
        value={copy.repeat}
        items={REPEATS}
        onValueChange={(repeat) => updateRoutine(copy.id, { repeat })}
        className="shrink-0"
      />
    </PopupShell>
  )
}
