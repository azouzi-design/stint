import type { DayRef, PasteTarget } from '@/data'
import type { DateKey } from '@/lib/dates'

/** What the DOM says about a right click, a menu key or a clipboard key. */
export interface MenuInput {
  /** The item under the pointer or in focus; null on empty space. */
  readonly itemId: string | null
  /** The day of the column, card or popover it is in. */
  readonly date: DateKey
  readonly view: 'week' | 'month'
  /** The minute under the pointer, rounded down to 15, in the week; null by keyboard and in the month. */
  readonly pointerMinute: number | null
}

/**
 * Where an action lands (spec 0015 AC-13): the item it acts on, and where a paste goes. By pointer in the week that is
 * the day at the minute under the pointer; in the month, and by keyboard, the day at the pasted item's own time.
 */
export function menuTarget(input: MenuInput): { readonly ref?: DayRef; readonly paste: PasteTarget } {
  const paste: PasteTarget = { date: input.date, startMin: input.view === 'week' ? input.pointerMinute : null }
  return input.itemId === null ? { paste } : { ref: { date: input.date, id: input.itemId }, paste }
}
