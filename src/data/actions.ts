import { toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { buildNewItem, nextOrderOn, type CreatableType } from './create'
import { useDataStore } from './data-store'
import { applyEventPatch, findEventSeries, type EventPatch } from './events'
import { useSessionStore } from './session-store'
import { selectStintTasks } from './selectors'
import { applyStintPatch, buildStintTask, type StintPatch } from './stint'
import { applyTaskPatch, type TaskPatch } from './tasks'
import type { EventItem, Fixture, Item, StintItem } from './types'

/** Replaces all data with a fixture and sets today from `now` (for stories and tests). */
export function loadFixture(fixture: Fixture, now: Date): void {
  useDataStore.setState({
    projects: fixture.projects,
    items: fixture.items,
    rules: fixture.rules,
    emptyDays: fixture.emptyDays,
  })
  useSessionStore.setState({ today: toDateKey(now), clock: fixture.clock })
}

/** Sets today's date (the midnight timer calls this). */
export function setToday(today: DateKey): void {
  useSessionStore.setState({ today })
}

/** Adds a new untitled item of `type` on `date` at `minute` (in memory only) and returns its id. */
export function createItem(type: CreatableType, date: DateKey, minute: Minutes): string {
  const id = crypto.randomUUID()
  const { items } = useDataStore.getState()
  const item = buildNewItem(type, date, minute, id, nextOrderOn(items, date))
  useDataStore.setState({ items: [...items, item] })
  return id
}

/** The stored event behind an event id or copy id, read at the moment of a click; undefined for anything else. */
export function findEvent(id: string): EventItem | undefined {
  return findEventSeries(useDataStore.getState().items, id)
}

/** Changes one event (a copy id writes to its series). An unknown id or another type does nothing. */
export function updateEvent(id: string, patch: EventPatch): void {
  const { items } = useDataStore.getState()
  const event = findEventSeries(items, id)
  if (event === undefined) return
  const next = applyEventPatch(event, patch)
  if (next !== event) useDataStore.setState({ items: items.map((item) => (item === event ? next : item)) })
}

/** The Stint with this id, read at the moment of a click; undefined for anything else. */
export function findStint(id: string): StintItem | undefined {
  return useDataStore.getState().items.find((item): item is StintItem => item.type === 'stint' && item.id === id)
}

/** The item behind a grid id that has a popup: an event (or one of its copies) or a Stint. */
export function findPopupItem(id: string): EventItem | StintItem | undefined {
  return findEvent(id) ?? findStint(id)
}

/** Puts `next` where `current` is, unless they are the same object. */
function replaceItem(current: Item, next: Item): void {
  if (next === current) return
  useDataStore.setState({ items: useDataStore.getState().items.map((item) => (item === current ? next : item)) })
}

/** Changes a Stint's title, notes or project. An unknown id or another type does nothing. */
export function updateStint(id: string, patch: StintPatch): void {
  const stint = findStint(id)
  if (stint !== undefined) replaceItem(stint, applyStintPatch(stint, patch))
}

/** Adds a task at the end of a Stint's list and returns its id; nothing for blank text or a Stint that is gone. */
export function addStintTask(stintId: string, text: string): string | undefined {
  const stint = findStint(stintId)
  if (stint === undefined) return undefined
  const { items, rules } = useDataStore.getState()
  const task = buildStintTask(stint, selectStintTasks({ items, rules }, stintId), text, crypto.randomUUID())
  if (task === undefined) return undefined
  useDataStore.setState({ items: [...items, task] })
  return task.id
}

/** Changes a task's text or done mark. An unknown id (a task already removed) or another type does nothing. */
export function updateTask(id: string, patch: TaskPatch): void {
  const task = useDataStore.getState().items.find((item) => item.id === id)
  if (task?.type === 'task') replaceItem(task, applyTaskPatch(task, patch))
}

/**
 * Removes one item; an event copy id removes its whole series, and a Stint takes its tasks with it. A Stint that is
 * not finished, or that the clock points at, stays. An unknown id does nothing.
 */
export function deleteItem(id: string): void {
  const { items } = useDataStore.getState()
  const target = findEventSeries(items, id)?.id ?? id
  const stint = findStint(target)
  if (stint !== undefined && (stint.status !== 'finished' || useSessionStore.getState().clock?.stintId === stint.id)) {
    return
  }
  const next = items.filter(
    (item) =>
      item.id !== target &&
      !(stint !== undefined && item.placement.kind === 'stint' && item.placement.stintId === stint.id),
  )
  if (next.length !== items.length) useDataStore.setState({ items: next })
}
