import { deleteItem, updateReminder, type ReminderItem } from '@/data'
import { formatMinutes } from '@/lib/dates'
import { Bell2Icon } from '@/ui/icons/Bell2Icon'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { ClockIcon } from '@/ui/icons/ClockIcon'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { MenuItem } from '@/ui/Menu'
import { PopupShell } from '@/ui/PopupShell'
import { TimeSelect } from '@/ui/TimeSelect'
import { startOptions } from '../event/times'
import { MoreMenu } from '@/ui/MoreMenu'
import type { PopupBodyProps } from '../popup-props'
import { ROW_CHECK, TEXT_MAX } from '../shared'
import { useFollowAnchor } from '../useFollowAnchor'
import { useRefocusTitle } from '../useRefocusTitle'

export type ReminderPopupProps = PopupBodyProps & { readonly reminder: ReminderItem }

/** The reminder popup (Figma `Reminder`): an optional message and the time. */
export function ReminderPopup({ reminder, open, getAnchor, focusTitle, onClose, onPressOutside, returnFocus }: ReminderPopupProps) {
  const messageRef = useRefocusTitle<HTMLTextAreaElement>(focusTitle)
  useFollowAnchor(getAnchor, String(reminder.startMin))
  const name = reminder.text.trim() === '' ? formatMinutes(reminder.startMin) : reminder.text

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      width="sm"
      getAnchor={getAnchor}
      keepOpenOnItem={reminder.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={<Bell2Icon filled />}
      title={`Reminder, ${name}`}
      // The header says the fixed word; the dialog's name (the hidden title) carries the message.
      titleField={
        <span aria-hidden className="truncate text-14 font-semibold">
          Reminder
        </span>
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <MoreMenu>
          <MenuItem
            icon={<TrashCanIcon />}
            onSelect={() => {
              onClose('delete')
              deleteItem(reminder.id)
            }}
          >
            Delete reminder
          </MenuItem>
        </MoreMenu>
      }
    >
      <textarea
        ref={messageRef}
        data-title=""
        aria-label="Message"
        placeholder="Reminder message (optional)"
        maxLength={TEXT_MAX}
        value={reminder.text}
        onChange={(change) => updateReminder(reminder.id, { text: change.target.value })}
        className="h-64 shrink-0 resize-none rounded-8 border border-border bg-background p-10 text-13 outline-hidden placeholder:text-icon focus-visible:shadow-focus"
      />
      <TimeSelect
        aria-label="Time"
        className="shrink-0"
        value={reminder.startMin}
        options={startOptions(reminder.startMin)}
        onChange={(startMin) => updateReminder(reminder.id, { startMin })}
        icon={<ClockIcon className="text-foreground-secondary" />}
        checkIcon={<Checkmark1Icon />}
      />
    </PopupShell>
  )
}
