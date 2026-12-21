import { dayOfMonth, daysInMonthOf, weekdayOf, type DateKey } from '@/lib/dates'
import type { RepeatKind } from './types'

/** True when `date` falls on the repeat of a series that starts on `startDate` (the caller checks the bounds). */
export function isRepeatDay(repeat: RepeatKind, startDate: DateKey, date: DateKey): boolean {
  switch (repeat) {
    case 'daily':
      return true
    case 'weekly':
      return weekdayOf(date) === weekdayOf(startDate)
    case 'monthly':
      // The 31st lands on the last day of shorter months.
      return dayOfMonth(date) === Math.min(dayOfMonth(startDate), daysInMonthOf(date))
    default: {
      const unreachable: never = repeat
      return unreachable
    }
  }
}
