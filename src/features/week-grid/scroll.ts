import type { Minutes } from '@/lib/dates'
import { GRID, minuteToY } from '@/lib/time-grid'

/** Where the hours first scroll to: the current time a third of the way down the visible hours, kept inside the content. */
export function initialScrollTop(nowMin: Minutes, clientHeight: number, scrollHeight: number): number {
  const wanted = GRID.pad + minuteToY(nowMin) - (clientHeight - GRID.header) / 3
  return Math.min(Math.max(0, scrollHeight - clientHeight), Math.max(0, wanted))
}
