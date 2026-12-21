import { dayFullLabel, formatMinutes, type DateKey, type Minutes } from './dates'

/** The words for a move: `Moved to Thursday 17 December, 10:15`; a month drop keeps the time, so it leaves it out. */
export function movedMessage(date: DateKey, startMin: Minutes | null, series: boolean): string {
  const where = startMin === null ? dayFullLabel(date) : `${dayFullLabel(date)}, ${formatMinutes(startMin)}`
  return series ? `Moved the whole series to ${where}` : `Moved to ${where}`
}

/** The words for a resize. */
export function resizedMessage(endMin: Minutes): string {
  return `Ends at ${formatMinutes(endMin)}`
}

/** The words for a paste. */
export function pastedMessage(date: DateKey, startMin: Minutes | null): string {
  return `Pasted on ${startMin === null ? dayFullLabel(date) : `${dayFullLabel(date)}, ${formatMinutes(startMin)}`}`
}

export const CUT_MESSAGE = 'Cut'
export const CLEARED_MESSAGE = 'Cleared'
export const COPIED_MESSAGE = 'Copied'

export const NO_CHANGE_MESSAGE = 'No change'
