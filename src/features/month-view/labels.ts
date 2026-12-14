import { dayFullLabel, type DateKey } from '@/lib/dates'

const itemsText = (count: number): string => (count === 1 ? '1 item' : `${count} items`)

/** The name of a day cell: `Tuesday 15 December, today, 9 items`; `no items` for an empty day. */
export function dayCellLabel(date: DateKey, isToday: boolean, count: number): string {
  return [dayFullLabel(date), isToday ? 'today' : '', count === 0 ? 'no items' : itemsText(count)]
    .filter((part) => part !== '')
    .join(', ')
}

/** The name of the `+N items` button: `Show all 9 items on Tuesday 15 December`. */
export function moreLabel(date: DateKey, count: number): string {
  return `Show all ${count} items on ${dayFullLabel(date)}`
}

/** The text of the `+N items` button. */
export function moreText(more: number): string {
  return `+${more} items`
}
