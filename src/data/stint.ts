import { minutesOfDay, type Minutes } from '@/lib/dates'
import type { StintClock, StintItem } from './types'

const MS_PER_MINUTE = 60_000

/** Whole minutes focused so far, from the clock alone: time since the start, minus paused time, never below 0. */
export function focusedMinutes(clock: StintClock, now: Date): number {
  const start = Date.parse(clock.startedAt)
  const end = clock.pausedAt === null ? now.getTime() : Date.parse(clock.pausedAt)
  const focusedMs = end - start - clock.pausedMs
  return Number.isFinite(focusedMs) ? Math.max(0, Math.floor(focusedMs / MS_PER_MINUTE)) : 0
}

/** The minute a Stint block is drawn to: its end when finished, else the current minute (at most 1440, always after the start). */
export function liveEndMin(item: StintItem, _clock: StintClock | null, now: Date): Minutes {
  if (item.endMin !== null) return item.endMin
  return Math.min(1440, Math.max(minutesOfDay(now), item.startMin + 1))
}
