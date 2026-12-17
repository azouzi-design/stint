import { addDaysToKey, type DateKey } from '@/lib/dates'
import type { MoveError } from './move-types'
import type { Minutes, PauseRange, ProcessItem } from './types'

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
  if (date < start) return false
  if (process.doneOn !== null && date > process.doneOn) return false
  // A day after today only shows where a pause ends: the day the process was moved to.
  if (date > today) return process.doneOn === null && process.pauses.some((pause) => pause.to === date)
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

/** The pauses of a process that is back on `from`: earlier ones stay, one covering `from` ends there, later ones go. */
function resumedFrom(pauses: readonly PauseRange[], from: DateKey): readonly PauseRange[] {
  return pauses.flatMap((pause): readonly PauseRange[] => {
    if (pause.to !== null && pause.to <= from) return [pause]
    if (pause.from >= from) return []
    return [{ from: pause.from, to: from }]
  })
}

/**
 * A process moved to a time and day. The same day only changes the time; a finished process or a past day is refused;
 * one that has not started takes the day as its start; a started one dropped on today resumes, and on a later day is
 * paused from tomorrow until then (that day shows it as its return day).
 */
export function moveProcess(
  process: ProcessItem,
  fromDate: DateKey,
  target: { readonly date: DateKey; readonly startMin: Minutes },
  today: DateKey,
): { readonly ok: true; readonly value: ProcessItem } | { readonly ok: false; readonly error: MoveError } {
  const timed: ProcessItem = process.startMin === target.startMin ? process : { ...process, startMin: target.startMin }
  if (target.date === fromDate) return { ok: true, value: timed }
  if (process.progress >= 100) return { ok: false, error: 'process-done' }
  if (target.date < today) return { ok: false, error: 'process-past' }
  if (process.placement.date > today) {
    return { ok: true, value: { ...timed, placement: { kind: 'day', date: target.date }, pauses: [] } }
  }
  const tomorrow = addDaysToKey(today, 1)
  const resumed = resumedFrom(process.pauses, target.date <= today ? today : tomorrow)
  // A pause that ends on the target (even an empty one for tomorrow) is what makes the process show there.
  const pauses = target.date > today ? [...resumed, { from: tomorrow, to: target.date }] : resumed
  return { ok: true, value: { ...timed, pauses } }
}
