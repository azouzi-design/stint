import type { DateKey } from '@/lib/dates'
import type { ProcessItem } from './types'

/** The fields a process edit may change. */
export type ProcessPatch = Partial<Pick<ProcessItem, 'text' | 'progress' | 'remind'>>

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

/**
 * The process with a patch applied, progress rounded and kept in 0 to 100. Reaching 100 sets `doneOn` to the later of
 * today and the start day; anything below clears it. The same object when nothing changes.
 */
export function applyProcessPatch(process: ProcessItem, patch: ProcessPatch, today: DateKey): ProcessItem {
  const { text = process.text, remind = process.remind } = patch
  const progress = Math.min(100, Math.max(0, Math.round(patch.progress ?? process.progress)))
  if (text === process.text && remind === process.remind && progress === process.progress) return process
  const start = process.placement.date
  const finished = process.doneOn ?? (today > start ? today : start)
  return { ...process, text, remind, progress, doneOn: progress === 100 ? finished : null }
}
