import type { DateKey } from '@/lib/dates'

/** One item of a day as the keyboard sees it: its id and where its top sits in the column. */
export interface NavItem {
  readonly id: string
  readonly top: number
}

/** One day column: its items in day order. */
export interface NavColumn {
  readonly date: DateKey
  readonly items: readonly NavItem[]
}

/** The focused element: an item, or (id null) the day's column itself. */
export interface NavPosition {
  readonly date: DateKey
  readonly id: string | null
}

/** Where a key press sends focus. */
export type NavResult =
  | { readonly kind: 'item'; readonly date: DateKey; readonly id: string }
  | { readonly kind: 'day'; readonly date: DateKey }
  /** Past Monday (-1) or Sunday (1): the grid steps the week and focuses the item nearest `top` on the new edge day. */
  | { readonly kind: 'cross'; readonly direction: -1 | 1; readonly top: number }
  | { readonly kind: 'none' }

export type NavKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'

/** The item whose top is nearest `top` (the earlier one on a tie), or the column itself when it is empty. */
export function nearestInColumn(column: NavColumn, top: number): NavResult {
  const nearest = column.items.reduce<NavItem | undefined>(
    (best, item) => (best === undefined || Math.abs(item.top - top) < Math.abs(best.top - top) ? item : best),
    undefined,
  )
  return nearest === undefined
    ? { kind: 'day', date: column.date }
    : { kind: 'item', date: column.date, id: nearest.id }
}

/**
 * Where focus goes for one arrow, Home or End key. Up and down move inside the day, left and right to the item
 * nearest in height on the next day, and past the week's edge ask the grid to step the week (a held key stops there).
 */
export function nextFocus(
  current: NavPosition,
  key: NavKey,
  columns: readonly NavColumn[],
  repeat: boolean,
): NavResult {
  const dayIndex = columns.findIndex((column) => column.date === current.date)
  if (dayIndex === -1) return { kind: 'none' }
  const column = columns[dayIndex]
  const index = current.id === null ? -1 : column.items.findIndex((item) => item.id === current.id)
  const at = (position: number): NavResult => {
    const item = column.items[position]
    return item === undefined ? { kind: 'none' } : { kind: 'item', date: column.date, id: item.id }
  }
  switch (key) {
    case 'ArrowUp':
      return index === -1 ? { kind: 'none' } : at(Math.max(0, index - 1))
    case 'ArrowDown':
      return index === -1 ? { kind: 'none' } : at(Math.min(column.items.length - 1, index + 1))
    case 'Home':
      return at(0)
    case 'End':
      return at(column.items.length - 1)
    case 'ArrowLeft':
    case 'ArrowRight': {
      const direction = key === 'ArrowLeft' ? -1 : 1
      const top = index === -1 ? 0 : column.items[index].top
      const next = columns[dayIndex + direction]
      if (next === undefined) return repeat ? { kind: 'none' } : { kind: 'cross', direction, top }
      return nearestInColumn(next, top)
    }
    default: {
      const unreachable: never = key
      return unreachable
    }
  }
}

/**
 * The one element that is a Tab stop: the item focused last, else the selected one, else today's first item,
 * else Monday's first item, else Monday's column. Anything not in the visible week is skipped.
 */
export function entryPosition(
  columns: readonly NavColumn[],
  lastFocused: NavPosition | null,
  selected: NavPosition | null,
  today: DateKey,
): NavPosition | undefined {
  const has = (position: NavPosition | null): position is NavPosition =>
    position !== null &&
    position.id !== null &&
    columns.some((column) => column.date === position.date && column.items.some((item) => item.id === position.id))
  if (has(lastFocused)) return lastFocused
  if (has(selected)) return selected
  const first = columns.find((column) => column.date === today && column.items.length > 0) ?? columns[0]
  if (first === undefined) return undefined
  return { date: first.date, id: first.items[0]?.id ?? null }
}
