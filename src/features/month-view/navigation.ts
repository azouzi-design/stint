import { addDaysToKey, mondayOf, monthKeyOf, type DateKey } from '@/lib/dates'
import { stepDate } from '@/app'

/** The keys that move between days. */
export type DayKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown'

const DAY_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']

/** True for a key that moves between days. */
export function isDayKey(key: string): key is DayKey {
  return DAY_KEYS.includes(key)
}

function target(date: DateKey, key: DayKey): DateKey {
  switch (key) {
    case 'ArrowLeft':
      return addDaysToKey(date, -1)
    case 'ArrowRight':
      return addDaysToKey(date, 1)
    case 'ArrowUp':
      return addDaysToKey(date, -7)
    case 'ArrowDown':
      return addDaysToKey(date, 7)
    case 'Home':
      return mondayOf(date)
    case 'End':
      return addDaysToKey(mondayOf(date), 6)
    case 'PageUp':
      return stepDate('month', date, -1)
    case 'PageDown':
      return stepDate('month', date, 1)
    default: {
      const unreachable: never = key
      return unreachable
    }
  }
}

/**
 * The day a key moves to, or `undefined` for no move. A target in another month is allowed (it switches month),
 * except for a held key, which stops at the month's edge.
 */
export function nextDay(date: DateKey, key: DayKey, shownMonth: string, repeat: boolean): DateKey | undefined {
  const next = target(date, key)
  if (next === date) return undefined
  if (repeat && monthKeyOf(next) !== shownMonth) return undefined
  return next
}
