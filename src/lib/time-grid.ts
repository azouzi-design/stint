import type { Minutes } from './dates'

/** The week grid's sizes in design pixels (the 14 px root of design.md); components write them as `px / 14` rem. */
export const GRID = {
  hour: 88,
  gutter: 60,
  header: 48,
  row: 20,
  note: 40,
  /** The space left between two stacked items. */
  gap: 4,
  /** How far each overlap level shifts an item right. */
  indent: 16,
  /** The tallest title line of a block. */
  title: 20,
  /** The space above 00:00 and below 24:00, so the first and last label are never clipped. */
  pad: 8,
  maxLevels: 3,
} as const

/** The height of one day in design pixels. */
export const DAY_HEIGHT = 24 * GRID.hour

/** Design pixels from the top of the day for a minute of the day. */
export function minuteToY(minute: Minutes): number {
  return (minute / 60) * GRID.hour
}

/** The minute of the day under a design pixel offset from the top of the day, rounded down and kept inside the day. */
export function yToMinute(y: number): Minutes {
  return Math.min(1439, Math.max(0, Math.floor((y / GRID.hour) * 60)))
}

/** Rounds a minute down to a multiple of `step`. */
export function snapDown(minute: Minutes, step: number): Minutes {
  return Math.floor(minute / step) * step
}

/** The shortest block that shows its chips: the title line, the chips and their padding. */
const CHIPS_MIN_HEIGHT = 48

/** Whether a block this tall (in design pixels) has room for its chips. */
export function showsBlockChips(height: number): boolean {
  return height >= CHIPS_MIN_HEIGHT
}

/** Design pixels to a rem string at the 14 px root. */
export function rem(px: number): string {
  return `${px / 14}rem`
}
