import { addDays, differenceInCalendarDays, format, getDay, getDaysInMonth, startOfDay, startOfWeek } from 'date-fns'

/** A local calendar date as 'yyyy-MM-dd'. Plain strings, so they compare and sort as text. */
export type DateKey = string
/** Minutes since local midnight (0 to 1439, or 1440 for an end time at midnight). */
export type Minutes = number

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** Formats a Date as its local 'yyyy-MM-dd'. */
export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd')
}

/** Returns true when the text is a real calendar date written as 'yyyy-MM-dd'. */
export function isDateKey(value: string): boolean {
  const match = DATE_KEY.exec(value)
  if (match === null) return false
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return toDateKey(date) === value
}

/** Turns a DateKey into a Date at local midnight. */
export function parseDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Moves a DateKey by whole calendar days (clock changes never shift the date). */
export function addDaysToKey(key: DateKey, days: number): DateKey {
  return toDateKey(addDays(parseDateKey(key), days))
}

/** Lists every DateKey from `from` to `to`, both included; empty when `from` is after `to`. */
export function eachDateKey(from: DateKey, to: DateKey): readonly DateKey[] {
  const count = differenceInCalendarDays(parseDateKey(to), parseDateKey(from))
  return Array.from({ length: Math.max(0, count + 1) }, (_, index) => addDaysToKey(from, index))
}

/** The Monday of the week a date falls in (weeks start on Monday until Settings decides otherwise). */
export function mondayOf(key: DateKey): DateKey {
  return toDateKey(startOfWeek(parseDateKey(key), { weekStartsOn: 1 }))
}

/** The 'yyyy-MM' month a date falls in. */
export function monthKeyOf(key: DateKey): string {
  return key.slice(0, 7)
}

/** Weekday of a date, 0 for Sunday through 6 for Saturday. */
export function weekdayOf(key: DateKey): number {
  return getDay(parseDateKey(key))
}

/** Day of the month, 1 to 31. */
export function dayOfMonth(key: DateKey): number {
  return Number(key.slice(8, 10))
}

/** How many days the month of a date has. */
export function daysInMonthOf(key: DateKey): number {
  return getDaysInMonth(parseDateKey(key))
}

/** Minutes since local midnight for a moment in time. */
export function minutesOfDay(date: Date): Minutes {
  return date.getHours() * 60 + date.getMinutes()
}

/** Writes minutes as 24 hour 'HH:mm' (24 hour until the Settings feature adds a choice). */
export function formatMinutes(minutes: Minutes): string {
  const clamped = Math.min(1440, Math.max(0, Math.floor(minutes)))
  const hours = Math.floor(clamped / 60)
  const rest = clamped % 60
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

/** A length as the popup writes it: `45m`, `1h`, `1.5h`, `1h10m`. */
export function formatLength(minutes: Minutes): string {
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (rest === 0) return `${hours}h`
  return rest === 30 ? `${hours}.5h` : `${hours}h${rest}m`
}

/** Milliseconds from a moment to the next local midnight (follows clock changes). */
export function msUntilMidnight(now: Date): number {
  return startOfDay(addDays(now, 1)).getTime() - now.getTime()
}

/** The full date a screen reader hears for a day: `Monday 14 December`. */
export function dayFullLabel(key: DateKey): string {
  return format(parseDateKey(key), 'EEEE d MMMM')
}

/** The weeks that cover a month, Monday to Sunday: the Monday on or before the 1st to the Sunday on or after the last day. */
export function monthGridWeeks(firstOfMonth: DateKey): readonly (readonly DateKey[])[] {
  const first = mondayOf(firstOfMonth)
  const last = addDaysToKey(mondayOf(addDaysToKey(firstOfMonth, daysInMonthOf(firstOfMonth) - 1)), 6)
  const days = eachDateKey(first, last)
  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7))
}
