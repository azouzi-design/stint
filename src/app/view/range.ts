import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns'
import { addDaysToKey, mondayOf, parseDateKey, toDateKey, type DateKey } from '@/lib/dates'
import type { ViewName } from './types'

export const MIN_YEAR = 1970
export const MAX_YEAR = 2100

/** True when a date's year is inside the supported 1970 to 2100 window. */
export function isSupportedDate(date: DateKey): boolean {
  const year = Number(date.slice(0, 4))
  return year >= MIN_YEAR && year <= MAX_YEAR
}

/** The days a view shows: Monday to Sunday for week, first to last day for month. */
export function visibleRange(view: ViewName, date: DateKey): { readonly from: DateKey; readonly to: DateKey } {
  switch (view) {
    case 'week': {
      const from = mondayOf(date)
      return { from, to: addDaysToKey(from, 6) }
    }
    case 'month': {
      const day = parseDateKey(date)
      return { from: toDateKey(startOfMonth(day)), to: toDateKey(endOfMonth(day)) }
    }
    default: {
      const unreachable: never = view
      return unreachable
    }
  }
}

const dayOf = (key: DateKey): number => Number(key.slice(8, 10))
const monthName = (key: DateKey): string => format(parseDateKey(key), 'MMM')
const yearOf = (key: DateKey): string => key.slice(0, 4)

/** The date range button's text: `14-20 Dec 2026`, `30 Nov-6 Dec 2026`, `28 Dec 2026-3 Jan 2027`, `December 2026`. */
export function formatRangeLabel(view: ViewName, date: DateKey): string {
  const { from, to } = visibleRange(view, date)
  switch (view) {
    case 'month':
      return format(parseDateKey(from), 'MMMM yyyy')
    case 'week': {
      if (yearOf(from) !== yearOf(to)) {
        return `${dayOf(from)} ${monthName(from)} ${yearOf(from)}-${dayOf(to)} ${monthName(to)} ${yearOf(to)}`
      }
      if (from.slice(0, 7) !== to.slice(0, 7)) {
        return `${dayOf(from)} ${monthName(from)}-${dayOf(to)} ${monthName(to)} ${yearOf(to)}`
      }
      return `${dayOf(from)}-${dayOf(to)} ${monthName(to)} ${yearOf(to)}`
    }
    default: {
      const unreachable: never = view
      return unreachable
    }
  }
}

/** Moves the anchor day one week (week view) or one month (month view, day clamped to the month's end); stops at the 1970 and 2100 edges. */
export function stepDate(view: ViewName, date: DateKey, delta: -1 | 1): DateKey {
  const next = view === 'week' ? addDaysToKey(date, delta * 7) : toDateKey(addMonths(parseDateKey(date), delta))
  return isSupportedDate(next) ? next : date
}
