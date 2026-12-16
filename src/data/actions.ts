import { toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { buildNewItem, nextOrderOn, type CreatableType } from './create'
import { useDataStore } from './data-store'
import { applyNotePatch, type NotePatch } from './notes'
import { applyEventPatch, findEventSeries, type EventPatch } from './events'
import { applyProcessPatch, type ProcessPatch } from './processes'
import { applyReminderPatch, type ReminderPatch } from './reminders'
import {
  findRoutineCopy,
  removeRoutineDay as removeDay,
  splitRoutineRule,
  stopRoutineAfter as stopAfter,
  storeRoutineCopy,
  type RoutineData,
  type RoutinePatch,
} from './routines'
import { useSessionStore } from './session-store'
import { selectStintTasks } from './selectors'
import { applyStintPatch, buildStintTask, type StintPatch } from './stint'
import { applyTaskPatch, type TaskPatch } from './tasks'
import type { EventItem, Fixture, GoalItem, Item, StintItem } from './types'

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

/**
 * The item behind a grid id that has a popup: any day item but a goal, a routine copy (stored or generated) or an
 * event copy (which reads as its series).
 */
export function findPopupItem(id: string): Exclude<Item, GoalItem> | undefined {
  const { items, rules } = useDataStore.getState()
  const stored = items.find((item) => item.id === id)
  if (stored !== undefined) return stored.type !== 'goal' && stored.placement.kind === 'day' ? stored : undefined
  return findRoutineCopy(rules, items, id) ?? findEvent(id)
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

/** The routine copy behind an id and the data it was read from; undefined for anything the rules do not schedule. */
function openedCopy(copyId: string) {
  const { rules, items } = useDataStore.getState()
  const copy = findRoutineCopy(rules, items, copyId)
  return copy === undefined ? undefined : { rules, items, copy }
}

/** Saves the rules and items of a routine write, unless nothing changed. */
function saveRoutine(next: RoutineData): void {
  const { rules, items } = useDataStore.getState()
  if (next.rules !== rules || next.items !== items) useDataStore.setState({ rules: next.rules, items: next.items })
}

/** Checks or unchecks one routine copy, storing it if it was only generated. */
export function setRoutineDone(copyId: string, done: boolean): void {
  const opened = openedCopy(copyId)
  if (opened === undefined) return
  const items = storeRoutineCopy(opened.items, opened.copy, { done })
  if (items !== opened.items) useDataStore.setState({ items })
}

/** Changes a routine's text, repeat or reminder from this copy on. */
export function updateRoutine(copyId: string, patch: RoutinePatch): void {
  const opened = openedCopy(copyId)
  if (opened !== undefined) saveRoutine(splitRoutineRule(opened.rules, opened.items, opened.copy, patch))
}

/** Ends a routine on this copy's date. */
export function stopRoutineAfter(copyId: string): void {
  const opened = openedCopy(copyId)
  if (opened !== undefined) saveRoutine(stopAfter(opened.rules, opened.items, opened.copy))
}

/** Removes this copy's day from its routine. */
export function removeRoutineDay(copyId: string): void {
  const opened = openedCopy(copyId)
  if (opened !== undefined) saveRoutine(removeDay(opened.rules, opened.items, opened.copy))
}

/** Changes a process's text, progress or reminder. An unknown id or another type does nothing. */
export function updateProcess(id: string, patch: ProcessPatch): void {
  const process = useDataStore.getState().items.find((item) => item.id === id)
  if (process?.type === 'process') replaceItem(process, applyProcessPatch(process, patch, useSessionStore.getState().today))
}

/** Changes a reminder's message or time. An unknown id or another type does nothing. */
export function updateReminder(id: string, patch: ReminderPatch): void {
  const reminder = useDataStore.getState().items.find((item) => item.id === id)
  if (reminder?.type === 'reminder') replaceItem(reminder, applyReminderPatch(reminder, patch))
}

/** Changes a note's title, body or project. An unknown id or another type does nothing. */
export function updateNote(id: string, patch: NotePatch): void {
  const note = useDataStore.getState().items.find((item) => item.id === id)
  if (note?.type === 'note') replaceItem(note, applyNotePatch(note, patch))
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
