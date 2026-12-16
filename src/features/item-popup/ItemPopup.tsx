import { useEffect, useState } from 'react'
import { useScope } from '@/app'
import { eventSeriesId, useItem, type Item } from '@/data'
import type { DateKey } from '@/lib/dates'
import type { AnchorGetter } from '@/lib/item-anchor'
import type { PopupCloseReason } from '@/ui/PopupShell'
import { EventPopup } from './event/EventPopup'
import { StintPopup } from './stint/StintPopup'

/** Why a popup closed: its own reasons, or one of the app's. */
export type ItemCloseReason = PopupCloseReason | 'switch' | 'view' | 'gone' | 'delete'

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
  const series = useItem(eventSeriesId(target.id))
  const opened = useItem(target.id)
  useScope('item-popup', open)

  // The last item seen stays on screen through the exit animation of a delete.
  const [kept, setKept] = useState<Item | undefined>(series)
  if (series !== undefined && series !== kept) setKept(series)

  const { getAnchor } = target
  useEffect(() => {
    if (!open) return
    if (series === undefined || (opened !== undefined && getAnchor() === null)) onClose('gone')
    else if (opened === undefined && series.type === 'event') onRetarget(series.id, series.placement.date)
  }, [getAnchor, onClose, onRetarget, open, opened, series])

  const item = series ?? kept
  if (item === undefined) return null
  switch (item.type) {
    case 'event':
      return (
        <EventPopup
          event={item}
          open={open}
          openId={target.id}
          getAnchor={getAnchor}
          focusTitle={target.focusTitle}
          onClose={onClose}
          onPressOutside={onPressOutside}
          returnFocus={returnFocus}
        />
      )
    case 'stint':
      return (
        <StintPopup
          stint={item}
          open={open}
          getAnchor={getAnchor}
          focusTitle={target.focusTitle}
          onClose={onClose}
          onPressOutside={onPressOutside}
          returnFocus={returnFocus}
        />
      )
    // Their popups come with feature 16.
    case 'task':
    case 'note':
    case 'routine':
    case 'process':
    case 'reminder':
    case 'goal':
      return null
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}
