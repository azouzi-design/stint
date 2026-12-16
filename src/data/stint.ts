import { minutesOfDay, type Minutes } from '@/lib/dates'
import { richTextToPlain } from '@/lib/rich-text'
import type { Item, StintClock, StintItem, TaskItem } from './types'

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
