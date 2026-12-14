import { addMonths, format } from 'date-fns'
import { addDaysToKey, eachDateKey, mondayOf, parseDateKey, toDateKey, type DateKey } from '@/lib/dates'
import { isSupportedDate, stepDate } from '@/app'

/** A calendar month as 'yyyy-MM'. */
export type MonthKey = string

/** The weeks the mini calendar always shows, so its height never changes between months. */
export const CALENDAR_WEEKS = 6

/** The first day of a month. */
export function firstOfMonth(month: MonthKey): DateKey {
  return `${month}-01`
}

/** Six weeks, Monday to Sunday, starting with the week that holds the 1st. */
export function calendarWeeks(month: MonthKey): readonly (readonly DateKey[])[] {
  const first = mondayOf(firstOfMonth(month))
  const days = eachDateKey(first, addDaysToKey(first, CALENDAR_WEEKS * 7 - 1))
  return Array.from({ length: CALENDAR_WEEKS }, (_, week) => days.slice(week * 7, week * 7 + 7))
}

/** The month before or after, or `undefined` past January 1970 or December 2100. */
export function shiftMonth(month: MonthKey, delta: -1 | 1): MonthKey | undefined {
  const next = toDateKey(addMonths(parseDateKey(firstOfMonth(month)), delta))
  return isSupportedDate(next) ? next.slice(0, 7) : undefined
}

/** The month as a title: `December 2026`. */
export function formatMonthTitle(month: MonthKey): string {
  return format(parseDateKey(firstOfMonth(month)), 'MMMM yyyy')
}

/** The keys that move focus between days. */
export type CalendarKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown'

const CALENDAR_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']

/** True for a key that moves focus between days. */
export function isCalendarKey(key: string): key is CalendarKey {
  return CALENDAR_KEYS.includes(key)
}

function target(day: DateKey, key: CalendarKey): DateKey {
  switch (key) {
    case 'ArrowLeft':
      return addDaysToKey(day, -1)
    case 'ArrowRight':
      return addDaysToKey(day, 1)
    case 'ArrowUp':
      return addDaysToKey(day, -7)
    case 'ArrowDown':
      return addDaysToKey(day, 7)
    case 'Home':
      return mondayOf(day)
    case 'End':
      return addDaysToKey(mondayOf(day), 6)
    case 'PageUp':
      return stepDate('month', day, -1)
    case 'PageDown':
      return stepDate('month', day, 1)
    default: {
      const unreachable: never = key
      return unreachable
    }
  }
}

/** The day a key moves focus to, or `undefined` when it stays put (already there, or past the 1970 to 2100 edges). */
export function moveDay(day: DateKey, key: CalendarKey): DateKey | undefined {
  const next = target(day, key)
  return next === day || !isSupportedDate(next) ? undefined : next
}

/** Where a day sits on the band of shown days: inside it, and whether it starts or ends the band on its row. */
export type BandPlace = { readonly inside: boolean; readonly start: boolean; readonly end: boolean }

/** A day's place on the band of the range the calendar shows (rows run Monday to Sunday). */
export function bandPlace(day: DateKey, range: { readonly from: DateKey; readonly to: DateKey }): BandPlace {
  const inside = day >= range.from && day <= range.to
  if (!inside) return { inside, start: false, end: false }
  return {
    inside,
    start: day === range.from || day === mondayOf(day),
    end: day === range.to || day === addDaysToKey(mondayOf(day), 6),
  }
}

/** A day button's name: `Monday 14 December 2026`, plus `, today` for today. */
export function dayButtonLabel(day: DateKey, today: DateKey): string {
  const name = format(parseDateKey(day), 'EEEE d MMMM yyyy')
  return day === today ? `${name}, today` : name
}
