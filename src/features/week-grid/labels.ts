import { format } from 'date-fns'
import { formatMinutes, parseDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { minuteToY } from '@/lib/time-grid'

/** The day header text: `Mon 12`. */
export function dayHeaderLabel(date: DateKey): string {
  return format(parseDateKey(date), 'EEE d')
}

/** True when an hour label is within 16 px of the now line, so the bold time label can take its place. */
export function nowLabelHides(hour: number, nowMinute: Minutes): boolean {
  return Math.abs(minuteToY(hour * 60) - minuteToY(nowMinute)) < 16
}

/** The hour labels `00:00` to `23:00`. */
export const HOUR_LABELS: readonly string[] = Array.from({ length: 24 }, (_, hour) => formatMinutes(hour * 60))
