import { richText } from '@/lib/rich-text'
import type { DateKey, Item, Minutes } from './types'

/** The item types the create menu on the grid can make. */
export type CreatableType = 'stint' | 'task' | 'note' | 'event' | 'reminder'

/** How long a new event or grid Stint runs, in minutes (spec 0009). */
export const NEW_ITEM_LENGTH_MIN = 60

const DAY_END_MIN = 1440

/** A new, untitled item of `type` on `date` at `minute`, shaped per spec 0009 (pure: the id and order come in). */
export function buildNewItem(type: CreatableType, date: DateKey, minute: Minutes, id: string, order: number): Item {
  const placement = { kind: 'day', date } as const
  const base = { id, order, projectId: null, placement, startMin: minute }
  const endMin = Math.min(minute + NEW_ITEM_LENGTH_MIN, DAY_END_MIN)
  switch (type) {
    case 'task':
      return { ...base, type: 'task', text: '', done: false }
    case 'note':
      return { ...base, type: 'note', title: '', body: richText('') }
    case 'reminder':
      return { ...base, type: 'reminder', text: '' }
    case 'event':
      return { ...base, type: 'event', title: '', endMin, link: null, notes: null, repeat: null }
    case 'stint':
      return { ...base, type: 'stint', title: null, status: 'finished', endMin, focusedMin: 0, notes: null }
    default: {
      const unreachable: never = type
      return unreachable
    }
  }
}

/**
 * The `order` for a new item on `date`: one more than the highest among stored day items there,
 * processes and routine copies left out (they sort on their own rules); 0 when there are none.
 */
export function nextOrderOn(items: readonly Item[], date: DateKey): number {
  return items.reduce(
    (next, item) =>
      item.placement.kind === 'day' &&
      item.placement.date === date &&
      item.type !== 'process' &&
      item.type !== 'routine'
        ? Math.max(next, item.order + 1)
        : next,
    0,
  )
}
