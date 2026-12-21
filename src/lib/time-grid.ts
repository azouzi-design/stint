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

const STEP = 15
const DAY_END = 1440

/** Design pixels of vertical travel as minutes, not rounded. */
export function pxToMinutes(designPx: number): number {
  return (designPx / GRID.hour) * 60
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step

/**
 * The start of a dragged item: with less than half a step of travel it stays, otherwise the start plus the travel
 * rounded to 15 minutes. A block (`lengthMin` set) stays inside the day; a row's start stays within 00:00 to 23:45.
 */
export function snapMoveStart(startMin: Minutes, travelMin: number, lengthMin: number | null): Minutes {
  if (roundTo(travelMin, STEP) === 0) return startMin
  const latest = lengthMin === null ? DAY_END - STEP : Math.max(0, DAY_END - lengthMin)
  return Math.min(latest, Math.max(0, roundTo(startMin + travelMin, STEP)))
}

/**
 * The end of a resized block: the multiple of 15 nearest the pointer, at least 15 minutes after the start (rounded up
 * to a multiple of 15) and at most 24:00. A start after 23:45 ends at 24:00.
 */
export function snapResizeEnd(startMin: Minutes, pointerMin: number): Minutes {
  const earliest = Math.ceil((startMin + STEP) / STEP) * STEP
  if (earliest >= DAY_END) return DAY_END
  return Math.min(DAY_END, Math.max(earliest, roundTo(pointerMin, STEP)))
}
