import { minutesOfDay, toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { richTextToPlain } from '@/lib/rich-text'
import type { Item, StintClock, StintItem, TaskItem } from './types'

const MS_PER_MINUTE = 60_000

/** A title as long as the popup allows (spec 0011). */
const TITLE_MAX = 80

/** When the current run of a clock ends: the pause instant, else `now`. */
const runEnd = (clock: StintClock, now: Date): number => (clock.pausedAt === null ? now.getTime() : Date.parse(clock.pausedAt))

/** Milliseconds focused so far: time since the start minus paused time, never below 0 and never past the timecap. */
export function focusedMs(clock: StintClock, now: Date): number {
  const ms = runEnd(clock, now) - Date.parse(clock.startedAt) - clock.pausedMs
  if (!Number.isFinite(ms)) return 0
  const cap = clock.plannedMin === null ? Infinity : clock.plannedMin * MS_PER_MINUTE
  return Math.min(cap, Math.max(0, ms))
}

/** Whole minutes focused so far, from the clock alone. */
export function focusedMinutes(clock: StintClock, now: Date): number {
  return Math.floor(focusedMs(clock, now) / MS_PER_MINUTE)
}

/** The instant (ms) a running countdown reaches zero; undefined with no timecap or while paused. */
export function timeUpInstant(clock: StintClock): number | undefined {
  if (clock.plannedMin === null || clock.pausedAt !== null) return undefined
  const instant = Date.parse(clock.startedAt) + clock.pausedMs + clock.plannedMin * MS_PER_MINUTE
  return Number.isFinite(instant) ? instant : undefined
}

export type StintPhase = 'running' | 'paused' | 'timeUp'

/** Which state a live Stint is in; time's up is read from the clock, never stored. */
export function stintPhase(clock: StintClock, now: Date): StintPhase {
  if (clock.pausedAt !== null) return 'paused'
  const instant = timeUpInstant(clock)
  return instant !== undefined && now.getTime() >= instant ? 'timeUp' : 'running'
}

/** The time the bar shows: what is left of the timecap, or the focused time when there is none. */
export function stintTime(clock: StintClock, now: Date): { readonly mode: 'left' | 'focused'; readonly ms: number } {
  const focused = focusedMs(clock, now)
  return clock.plannedMin === null
    ? { mode: 'focused', ms: focused }
    : { mode: 'left', ms: clock.plannedMin * MS_PER_MINUTE - focused }
}

/** The minute of an instant on a Stint's day: 1440 when the instant fell on a later day. */
function minuteOnDay(instant: Date, date: DateKey): Minutes {
  return toDateKey(instant) > date ? 1440 : minutesOfDay(instant)
}

/** An end minute that is always after the start and never past midnight. */
const endAfter = (startMin: Minutes, minute: Minutes): Minutes => Math.min(1440, Math.max(minute, startMin + 1))

/**
 * The minute a Stint block is drawn to: its end when finished, the minute time ran out in time's up, else the current
 * minute (1440 once the day has changed). Always after the start.
 */
export function liveEndMin(item: StintItem, clock: StintClock | null, now: Date): Minutes {
  if (item.endMin !== null) return item.endMin
  const date = item.placement.kind === 'day' ? item.placement.date : toDateKey(now)
  const ranOut = clock !== null && stintPhase(clock, now) === 'timeUp' ? timeUpInstant(clock) : undefined
  const until = ranOut !== undefined && toDateKey(now) <= date ? new Date(ranOut) : now
  return endAfter(item.startMin, minuteOnDay(until, date))
}

/** What `Enter` in the Stint bar starts. */
export interface StintStart {
  /** Null means no timecap. */
  readonly plannedMin: number | null
  readonly title: string | null
}

/** A Stint that starts now and its clock. */
export function buildLiveStint(
  date: DateKey,
  minute: Minutes,
  now: Date,
  start: StintStart,
  id: string,
  order: number,
): { readonly item: StintItem; readonly clock: StintClock } {
  const title = start.title?.slice(0, TITLE_MAX) ?? ''
  return {
    item: {
      type: 'stint',
      id,
      order,
      projectId: null,
      placement: { kind: 'day', date },
      title: title === '' ? null : title,
      startMin: minute,
      endMin: null,
      focusedMin: 0,
      status: 'running',
      notes: null,
    },
    clock: { stintId: id, plannedMin: start.plannedMin, startedAt: now.toISOString(), pausedAt: null, pausedMs: 0, timeUpAt: null },
  }
}

/** The clock paused at `now`; the same clock when it is not running (paused already, or in time's up). */
export function pauseClock(clock: StintClock, now: Date): StintClock {
  return stintPhase(clock, now) === 'running' ? { ...clock, pausedAt: now.toISOString() } : clock
}

/** The clock running again, with the pause added to the paused time; the same clock when it is not paused. */
export function resumeClock(clock: StintClock, now: Date): StintClock {
  if (clock.pausedAt === null) return clock
  const paused = Math.max(0, now.getTime() - Date.parse(clock.pausedAt))
  return { ...clock, pausedAt: null, pausedMs: clock.pausedMs + paused }
}

/**
 * The clock with `minutes` more on its timecap, counting the wait since time ran out as paused; the same clock when
 * it is not in time's up.
 */
export function extendClock(clock: StintClock, minutes: number, now: Date): StintClock {
  const instant = timeUpInstant(clock)
  if (clock.plannedMin === null || instant === undefined || now.getTime() < instant) return clock
  return { ...clock, plannedMin: clock.plannedMin + minutes, pausedMs: clock.pausedMs + (now.getTime() - instant) }
}

/** True when stopping now would throw the Stint away: under a minute focused and nothing typed into it. */
export function isDiscardable(clock: StintClock, now: Date, hasContent: boolean): boolean {
  return !hasContent && focusedMs(clock, now) < MS_PER_MINUTE
}

export type FinishedStint = { readonly kind: 'save'; readonly item: StintItem } | { readonly kind: 'discard' }

/**
 * A live Stint as it ends. `stop` ends it now (or throws it away, see `isDiscardable`); `timeUp` ends it at the
 * moment time ran out. A Stint never crosses midnight, and its focused time never exceeds its length.
 */
export function finishStint(
  item: StintItem,
  clock: StintClock,
  now: Date,
  hasContent: boolean,
  mode: 'stop' | 'timeUp',
): FinishedStint {
  const ranOut = mode === 'timeUp' ? timeUpInstant(clock) : undefined
  if (ranOut === undefined && isDiscardable(clock, now, hasContent)) return { kind: 'discard' }
  const until = ranOut === undefined ? now : new Date(ranOut)
  const date = item.placement.kind === 'day' ? item.placement.date : toDateKey(until)
  const endMin = endAfter(item.startMin, minuteOnDay(until, date))
  const focused = focusedMinutes(clock, until)
  return { kind: 'save', item: { ...item, status: 'finished', endMin, focusedMin: Math.min(focused, endMin - item.startMin) } }
}

/** How many of one Stint's tasks are done. */
export interface TaskCounts {
  readonly done: number
  readonly total: number
}

/** The done and total tasks of every Stint that holds at least one, by Stint id. */
export function selectStintTaskCounts(items: readonly Item[]): ReadonlyMap<string, TaskCounts> {
  return items.reduce((counts, item) => {
    if (item.type !== 'task' || item.placement.kind !== 'stint') return counts
    const { done, total } = counts.get(item.placement.stintId) ?? { done: 0, total: 0 }
    // The accumulator is this function's own, so it is filled in place.
    return counts.set(item.placement.stintId, { done: done + (item.done ? 1 : 0), total: total + 1 })
  }, new Map<string, TaskCounts>())
}

export type StintPatch = Partial<Pick<StintItem, 'title' | 'notes' | 'projectId'>>

/** A Stint with a patch applied: an empty title and textless notes become null; the same object when nothing changes. */
export function applyStintPatch(stint: StintItem, patch: StintPatch): StintItem {
  const merged = { ...stint, ...patch }
  const next: StintItem = {
    ...merged,
    title: merged.title === '' ? null : merged.title,
    notes: richTextToPlain(merged.notes) === '' ? null : merged.notes,
  }
  const changed = (Object.keys(next) as (keyof StintItem)[]).some((key) => next[key] !== stint[key])
  return changed ? next : stint
}

const TASK_ORDER_STEP = 1000

/** A new task at the end of a Stint's list, in the Stint's project; undefined for blank text. */
export function buildStintTask(
  stint: StintItem,
  existingTasks: readonly TaskItem[],
  text: string,
  id: string,
): TaskItem | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return undefined
  const last = existingTasks.reduce((highest, task) => Math.max(highest, task.order), 0)
  return {
    type: 'task',
    id,
    order: last + TASK_ORDER_STEP,
    projectId: stint.projectId,
    placement: { kind: 'stint', stintId: stint.id },
    text: trimmed,
    done: false,
    startMin: null,
  }
}
