import { useMemo } from 'react'
import type { DateKey } from '@/lib/dates'
import type { Clipboard } from './clipboard'
import { useDataStore } from './data-store'
import {
  selectItem,
  selectItemsInRange,
  selectNotes,
  selectPlanItems,
  selectStint,
  selectStintTasks,
} from './selectors'
import { useSessionStore } from './session-store'
import { selectStintTaskCounts, type TaskCounts } from './stint'
import type { Item, LiveStint, NoteItem, PlanScope, Project, RoutineRule, TaskItem, User } from './types'

// Every hook selects stable slices from the stores and builds its answer in `useMemo`, so it returns
// the same reference until the data it reads changes (a selector that builds a new array inside zustand would loop).

/** Every day from `from` to `to` mapped to its sorted items: stored, routine copies and shown processes. */
export function useItemsInRange(from: DateKey, to: DateKey): ReadonlyMap<DateKey, readonly Item[]> {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  const today = useSessionStore((state) => state.today)
  return useMemo(() => selectItemsInRange({ items, rules }, from, to, today), [items, rules, from, to, today])
}

/** One item by id, including routine copies that exist only as a rule and a date. */
export function useItem(id: string): Item | undefined {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  return useMemo(() => selectItem({ items, rules }, id), [items, rules, id])
}

/** One routine rule by id. */
export function useRoutineRule(id: string): RoutineRule | undefined {
  const rules = useDataStore((state) => state.rules)
  return useMemo(() => rules.find((rule) => rule.id === id), [rules, id])
}

/** All projects, deleted ones included (flagged). */
export function useProjects(): readonly Project[] {
  return useDataStore((state) => state.projects)
}

/** One project by id. */
export function useProject(id: string | null): Project | undefined {
  const projects = useDataStore((state) => state.projects)
  return useMemo(() => projects.find((project) => project.id === id), [projects, id])
}

/** The running or paused Stint with its clock, or undefined. */
export function useStint(): LiveStint | undefined {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  const clock = useSessionStore((state) => state.clock)
  return useMemo(() => selectStint({ items, rules }, clock), [items, rules, clock])
}

/** The goals, notes and backlog of one week (key is its Monday) or month (key is 'yyyy-MM'). */
export function usePlanItems(scope: PlanScope, key: string): readonly Item[] {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  return useMemo(() => selectPlanItems({ items, rules }, scope, key), [items, rules, scope, key])
}

/** The tasks inside one Stint. */
export function useStintTasks(stintId: string): readonly TaskItem[] {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  return useMemo(() => selectStintTasks({ items, rules }, stintId), [items, rules, stintId])
}

/** The done and total tasks of every Stint that has tasks, by Stint id. */
export function useStintTaskCounts(): ReadonlyMap<string, TaskCounts> {
  const items = useDataStore((state) => state.items)
  return useMemo(() => selectStintTaskCounts(items), [items])
}

/** Every note, newest first. */
export function useNotes(): readonly NoteItem[] {
  const items = useDataStore((state) => state.items)
  const rules = useDataStore((state) => state.rules)
  return useMemo(() => selectNotes({ items, rules }), [items, rules])
}

/** The signed in user (the fixture user in Phase 1), or null when signed out. */
export function useUser(): User | null {
  return useSessionStore((state) => state.user)
}

/** The current day, moved at midnight by the app's midnight timer. */
export function useToday(): DateKey {
  return useSessionStore((state) => state.today)
}

/** What Copy or Cut holds, or null when nothing; for the context menu's enabled states. */
export function useClipboard(): Clipboard | null {
  return useSessionStore((state) => state.clipboard)
}
