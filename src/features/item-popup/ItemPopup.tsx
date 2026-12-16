import { useEffect, useState } from 'react'
import { useScope } from '@/app'
import { eventSeriesId, useItem, type Item } from '@/data'
import type { DateKey } from '@/lib/dates'
import type { AnchorGetter } from '@/lib/item-anchor'
import type { PopupCloseReason } from '@/ui/PopupShell'
import { EventPopup } from './event/EventPopup'
import { NotePopup } from './note/NotePopup'
import { ProcessPopup } from './process/ProcessPopup'
import { ReminderPopup } from './reminder/ReminderPopup'
import { RoutinePopup } from './routine/RoutinePopup'
import { TaskPopup } from './task/TaskPopup'
import { StintPopup } from './stint/StintPopup'

/** Why a popup closed: its own reasons, or one of the app's. */
export type ItemCloseReason = PopupCloseReason | 'switch' | 'view' | 'gone' | 'delete' | 'notes'

/** The item a popup is open on. */
export interface ItemTarget {
  readonly id: string
  /** The day it was opened on. */
  readonly date: DateKey
  readonly getAnchor: AnchorGetter
  /** Goes up to move focus back into the title. */
  readonly focusTitle: number
}

export type ItemPopupProps = {
  readonly target: ItemTarget
  /** False while it closes, so the exit animation runs. */
  readonly open: boolean
  readonly onClose: (reason: ItemCloseReason) => void
  /** The opened repeat copy no longer exists: move to the event itself. */
  readonly onRetarget: (id: string, date: DateKey) => void
  readonly onPressOutside?: () => void
  /** Where focus goes once it has closed; null leaves it alone. */
  readonly returnFocus?: () => HTMLElement | null
}

/** The one item popup host: it picks the body for the item's type. Give it a new `key` to switch items. */
export function ItemPopup({ target, open, onClose, onRetarget, onPressOutside, returnFocus }: ItemPopupProps) {
  const opened = useItem(target.id)
  const series = useItem(eventSeriesId(target.id))
  // The opened item itself (a routine copy included); only an event copy, or one that is gone, means its series.
  const isEventCopy = opened?.type === 'event' && opened.id !== eventSeriesId(opened.id)
  const current = opened !== undefined && !isEventCopy ? opened : series?.type === 'event' ? series : undefined
  useScope('item-popup', open)

  // The last item seen stays on screen through the exit animation of a delete.
  const [kept, setKept] = useState<Item | undefined>(current)
  if (current !== undefined && current !== kept) setKept(current)

  const { getAnchor } = target
  useEffect(() => {
    if (!open) return
    if (current === undefined || (opened !== undefined && getAnchor() === null)) onClose('gone')
    else if (opened === undefined && current.type === 'event') onRetarget(current.id, current.placement.date)
  }, [current, getAnchor, onClose, onRetarget, open, opened])

  const item = current ?? kept
  if (item === undefined) return null
  const body = {
    open,
    getAnchor,
    focusTitle: target.focusTitle,
    onClose,
    onPressOutside,
    returnFocus,
  }
  switch (item.type) {
    case 'event':
      return <EventPopup event={item} openId={target.id} {...body} />
    case 'stint':
      return <StintPopup stint={item} {...body} />
    case 'task':
      return <TaskPopup task={item} {...body} />
    case 'routine':
      return <RoutinePopup copy={item} {...body} />
    case 'process':
      return <ProcessPopup process={item} {...body} />
    case 'reminder':
      return <ReminderPopup reminder={item} {...body} />
    case 'note':
      return <NotePopup note={item} {...body} />
    // Goals live in the Plan panel, not on the grid.
    case 'goal':
      return null
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}
