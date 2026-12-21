import type { RoutineRule, StintClock, TaskItem } from './types'

/** Freezes a value and everything inside it, so a test fails loudly if code writes to its input. */
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(deepFreeze)
  }
  return value
}

/** A routine rule for tests, daily from 2026-12-01 unless overridden. */
export function rule(overrides: Partial<RoutineRule> = {}): RoutineRule {
  return {
    id: 'r1',
    text: 'Stretch',
    repeat: 'daily',
    projectId: null,
    startDate: '2026-12-01',
    endDate: null,
    startMin: 0,
    skip: [],
    remind: false,
    anchorDate: null,
    ...overrides,
  }
}

/** A task on a day for tests. */
export function task(id: string, date: string, overrides: { readonly startMin?: number } & Partial<Omit<TaskItem, 'placement' | 'startMin'>> = {}): TaskItem {
  const { startMin = 0, ...rest } = overrides
  return {
    type: 'task',
    id,
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date },
    text: id,
    done: false,
    startMin,
    ...rest,
  }
}

/** A clock that started at `startedAt` for tests. */
export function clock(startedAt: string, overrides: Partial<StintClock> = {}): StintClock {
  return { stintId: 's1', plannedMin: 50, startedAt, pausedAt: null, pausedMs: 0, timeUpAt: null, ...overrides }
}
