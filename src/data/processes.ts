import type { DateKey } from '@/lib/dates'
import type { ProcessItem } from './types'

/**
 * True when a process shows on a day. Its start day always shows. Later days show from the start
 * through `doneOn` when done, or through `today` when open, except inside a pause (`from` included,
 * `to` excluded, `null` meaning until resumed). Days after `today` never show.
 */
export function isProcessShownOn(process: ProcessItem, date: DateKey, today: DateKey): boolean {
  const start = process.placement.date
  if (date === start) return true
  if (date < start || date > today) return false
  if (process.doneOn !== null && date > process.doneOn) return false
  return !process.pauses.some((pause) => date >= pause.from && (pause.to === null || date < pause.to))
}
