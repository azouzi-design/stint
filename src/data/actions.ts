import { minutesOfDay, toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { buildNewItem, nextOrderOn, type CreatableType } from './create'
import { useDataStore } from './data-store'
import { applyNotePatch, type NotePatch } from './notes'
import { applyEventPatch, findEventSeries, type EventPatch } from './events'
import { applyProcessPatch, type ProcessPatch } from './processes'
import { applyProjectPatch, buildProject, type ProjectPatch } from './projects'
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
import { applyClear, applyCopy, applyCut, applyPaste } from './clipboard'
import { applyMove, applyResize, type DayRef, type MoveError, type MoveTarget, type PasteTarget, type Result } from './move'
import { useSessionStore } from './session-store'
import { selectStintTasks, startMinOf } from './selectors'
import {
  applyStintPatch,
  buildLiveStint,
  buildStintTask,
  extendClock,
  finishStint,
  liveEndMin,
  pauseClock,
  resumeClock,
  stintPhase,
  type StintPatch,
  type StintStart,
} from './stint'
import { applyTaskPatch, type TaskPatch } from './tasks'
import type { EventItem, Fixture, GoalItem, Item, ProjectColorKey, StintClock, StintItem } from './types'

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

/** The Stint the clock points at, with its clock, read at the moment of an action. */
function liveStint(): { readonly item: StintItem; readonly clock: StintClock } | undefined {
  const { clock } = useSessionStore.getState()
  const item = clock === null ? undefined : findStint(clock.stintId)
  return clock === null || item === undefined ? undefined : { item, clock }
}

/** Starts a Stint now on today and returns its id; nothing while another one is live. */
export function startStint(start: StintStart, now: Date): string | undefined {
  if (useSessionStore.getState().clock !== null) return undefined
  const { items } = useDataStore.getState()
  const date = toDateKey(now)
  const { item, clock } = buildLiveStint(date, minutesOfDay(now), now, start, crypto.randomUUID(), nextOrderOn(items, date))
  useDataStore.setState({ items: [...items, item] })
  useSessionStore.setState({ clock })
  return item.id
}

/** Saves a changed clock and the status that goes with it; nothing when the clock did not change. */
function setClock(item: StintItem, current: StintClock, clock: StintClock, status: StintItem['status']): void {
  if (clock === current) return
  replaceItem(item, { ...item, status })
  useSessionStore.setState({ clock })
}

/** Pauses the running Stint. In time's up, or with no live Stint, nothing changes. */
export function pauseStint(now: Date): void {
  const live = liveStint()
  if (live !== undefined) setClock(live.item, live.clock, pauseClock(live.clock, now), 'paused')
}

/** Resumes the paused Stint. */
export function resumeStint(now: Date): void {
  const live = liveStint()
  if (live !== undefined) setClock(live.item, live.clock, resumeClock(live.clock, now), 'running')
}

/** Adds minutes to a Stint in time's up and runs it on; otherwise nothing changes. */
export function extendStint(minutes: number, now: Date): void {
  const live = liveStint()
  if (live === undefined) return
  const clock = extendClock(live.clock, minutes, now)
  if (clock !== live.clock) useSessionStore.setState({ clock })
}

/** Ends the live Stint: saved as finished, or removed with its tasks. */
function endStint(now: Date, mode: 'stop' | 'timeUp'): 'saved' | 'discarded' | undefined {
  const live = liveStint()
  if (live === undefined) return undefined
  const { item, clock } = live
  const { items } = useDataStore.getState()
  const isTask = (other: Item) => other.placement.kind === 'stint' && other.placement.stintId === item.id
  const finished = finishStint(item, clock, now, item.notes !== null || items.some(isTask), mode)
  useSessionStore.setState({ clock: null })
  if (finished.kind === 'discard') {
    useDataStore.setState({ items: items.filter((other) => other !== item && !isTask(other)) })
    return 'discarded'
  }
  replaceItem(item, finished.item)
  return 'saved'
}

/** Ends a Stint in time's up at the moment time ran out; otherwise nothing changes. */
export function finishTimeUp(now: Date): void {
  const live = liveStint()
  if (live !== undefined && stintPhase(live.clock, now) === 'timeUp') endStint(now, 'timeUp')
}

/** Stops the live Stint. In time's up it ends it at the moment time ran out, like Done. */
export function stopStint(now: Date): 'saved' | 'discarded' | undefined {
  const live = liveStint()
  if (live === undefined) return undefined
  return endStint(now, stintPhase(live.clock, now) === 'timeUp' ? 'timeUp' : 'stop')
}

/** Adds a project and returns its id; an empty name adds nothing and returns undefined. */
export function createProject(name: string, colorKey: ProjectColorKey): string | undefined {
  const project = buildProject(crypto.randomUUID(), name, colorKey)
  if (project === undefined) return undefined
  useDataStore.setState((state) => ({ projects: [...state.projects, project] }))
  return project.id
}

/** Renames or recolors a project; every item of it follows. An unknown id does nothing. */
export function updateProject(id: string, patch: ProjectPatch): void {
  useDataStore.setState((state) => ({
    projects: state.projects.map((project) => (project.id === id ? applyProjectPatch(project, patch) : project)),
  }))
}

/** Deletes a project: its items stay and show a grey `~deleted-<name>` dot. An unknown id does nothing. */
export function deleteProject(id: string): void {
  useDataStore.setState((state) => ({
    projects: state.projects.map((project) => (project.id === id ? { ...project, deleted: true } : project)),
  }))
}

/** Moves an item to a day and start (one write); returns where it shows now, or why it was refused. */
export function moveItem(ref: DayRef, target: MoveTarget): { readonly ok: true; readonly value: DayRef } | { readonly ok: false; readonly error: MoveError } {
  const { items, rules } = useDataStore.getState()
  const result = applyMove({ items, rules }, ref, target, useSessionStore.getState().today)
  if (!result.ok) return result
  const next = result.value
  if (next.items !== items || next.rules !== rules) useDataStore.setState({ items: next.items, rules: next.rules })
  return { ok: true, value: next.ref }
}

/** Changes the end of an event or a finished Stint (one write); returns the item's ref, or why it was refused. */
export function resizeItem(ref: DayRef, endMin: Minutes): { readonly ok: true; readonly value: DayRef } | { readonly ok: false; readonly error: MoveError } {
  const { items, rules } = useDataStore.getState()
  const result = applyResize({ items, rules }, ref, endMin)
  if (!result.ok) return result
  if (result.value.items !== items) useDataStore.setState({ items: result.value.items, rules: result.value.rules })
  return { ok: true, value: ref }
}

/** The start and end the store holds for an item right now (null where it has none); undefined when it is gone. */
export function storedTimes(id: string): { readonly startMin: Minutes | null; readonly endMin: Minutes | null } | undefined {
  const { items } = useDataStore.getState()
  const item = findEventSeries(items, id) ?? items.find((candidate) => candidate.id === id)
  if (item === undefined) return undefined
  return { startMin: startMinOf(item), endMin: 'endMin' in item ? item.endMin : null }
}

const NOT_FOUND = { ok: false, error: 'not-found' } as const

/** Holds a snapshot of an item as a copy; false when the item is gone or cannot be copied. */
export function copyItem(ref: DayRef, now: Date): boolean {
  const { items, rules } = useDataStore.getState()
  const stint = items.find((item): item is StintItem => item.type === 'stint' && item.id === ref.id)
  const live = stint !== undefined && stint.endMin === null ? liveEndMin(stint, useSessionStore.getState().clock, now) : null
  const clipboard = applyCopy({ items, rules }, ref, live)
  if (clipboard === undefined) return false
  useSessionStore.setState({ clipboard })
  return true
}

/** Removes an item and holds it for its first paste. */
export function cutItem(ref: DayRef): Result<null, MoveError> {
  const { items, rules } = useDataStore.getState()
  const result = applyCut({ items, rules }, ref)
  if (!result.ok) return result
  useDataStore.setState({ items: result.value.items, rules: result.value.rules })
  useSessionStore.setState({ clipboard: result.value.clipboard })
  return { ok: true, value: null }
}

/** Pastes the clipboard at a target; returns where the item shows now. */
export function pasteItem(target: PasteTarget): Result<DayRef, MoveError> {
  const { clipboard, today } = useSessionStore.getState()
  if (clipboard === null) return NOT_FOUND
  const { items, rules } = useDataStore.getState()
  const result = applyPaste({ items, rules }, clipboard, target, today, () => crypto.randomUUID())
  if (!result.ok) return result
  useDataStore.setState({ items: result.value.items, rules: result.value.rules })
  useSessionStore.setState({ clipboard: result.value.clipboard })
  return { ok: true, value: result.value.ref }
}

/** Clears an item the way the popup's delete does. */
export function clearItem(ref: DayRef): Result<null, MoveError> {
  const { items, rules } = useDataStore.getState()
  const result = applyClear({ items, rules }, ref)
  if (!result.ok) return result
  useDataStore.setState({ items: result.value.items, rules: result.value.rules })
  return { ok: true, value: null }
}
