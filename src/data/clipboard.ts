import type { DateKey, Minutes } from '@/lib/dates'
import { nextOrderOn } from './create'
import { eventCopyId, findEventSeries } from './events'
import { applyMove, lookupItem } from './move'
import type { DayRef, MoveError, PasteTarget, Result } from './move-types'
import { isRoutineScheduled, moveRoutineCopy, removeRoutineDay } from './routines'
import { startMinOf, type ItemsState } from './selectors'
import type { EventItem, Item, RoutineItem, StintItem, TaskItem } from './types'

/** What Copy or Cut holds: a snapshot of the item (an event copy as its series, a routine copy as itself). */
export interface Clipboard {
  /** `cut` until its first paste, then `copy`. */
  readonly mode: 'copy' | 'cut'
  readonly item: Item
  /** A Stint's own tasks, else empty. */
  readonly tasks: readonly TaskItem[]
  /** The day it was copied or cut from. */
  readonly fromDate: DateKey
}

/** What the context menu offers for an item (or for empty space). */
export interface ItemMenuState {
  readonly copy: boolean
  readonly cut: boolean
  readonly paste: boolean
  readonly clear: boolean
}

const DAY_END = 1440
const STEP = 15

const tasksOf = (items: readonly Item[], stintId: string): readonly TaskItem[] =>
  items.filter(
    (item): item is TaskItem => item.type === 'task' && item.placement.kind === 'stint' && item.placement.stintId === stintId,
  )

/** The block length of an event or a Stint snapshot, or null for a row. */
function lengthOf(item: Item): number | null {
  if (item.type === 'event') return item.endMin - item.startMin
  if (item.type === 'stint' && item.endMin !== null) return item.endMin - item.startMin
  return null
}

/** The event series behind a ref (the item itself when it is not a copy). */
function snapshotOf(data: ItemsState, ref: DayRef, liveEndMin: Minutes | null): Clipboard | undefined {
  const item = lookupItem(data, ref)
  if (item === undefined || item.type === 'goal') return undefined
  const base = { fromDate: ref.date, tasks: [] as readonly TaskItem[] }
  switch (item.type) {
    case 'event': {
      const series = findEventSeries(data.items, ref.id)
      return series === undefined ? undefined : { mode: 'copy', item: series, ...base }
    }
    case 'stint': {
      const end =
        item.endMin ?? Math.min(DAY_END, Math.max(item.startMin + STEP, Math.ceil((liveEndMin ?? item.startMin + STEP) / STEP) * STEP))
      return { mode: 'copy', item: { ...item, endMin: end }, ...base, tasks: tasksOf(data.items, item.id) }
    }
    default:
      return { mode: 'copy', item, ...base }
  }
}

/** A snapshot for Copy; undefined when the item is gone or cannot be copied. */
export function applyCopy(data: ItemsState, ref: DayRef, liveEndMin: Minutes | null): Clipboard | undefined {
  return snapshotOf(data, ref, liveEndMin)
}

const without = (items: readonly Item[], ids: ReadonlySet<string>): readonly Item[] => items.filter((item) => !ids.has(item.id))

/** Removes an item as Clear and Cut do: a Stint with its tasks, a routine copy for that day only, an event copy as its series. */
function removed(data: ItemsState, ref: DayRef, item: Item): ItemsState {
  if (item.type === 'routine') return removeRoutineDay(data.rules, data.items, item)
  if (item.type === 'stint') {
    return { rules: data.rules, items: without(data.items, new Set([item.id, ...tasksOf(data.items, item.id).map((task) => task.id)])) }
  }
  const id = item.type === 'event' ? (findEventSeries(data.items, ref.id)?.id ?? ref.id) : item.id
  return { rules: data.rules, items: without(data.items, new Set([id])) }
}

/** Cut: removes the item at once and holds it. A running or paused Stint and a process cannot be cut. */
export function applyCut(data: ItemsState, ref: DayRef): Result<ItemsState & { readonly clipboard: Clipboard }, MoveError> {
  const item = lookupItem(data, ref)
  if (item === undefined || item.type === 'goal') return { ok: false, error: 'not-found' }
  if (item.type === 'stint' && item.status !== 'finished') return { ok: false, error: 'live-stint' }
  if (item.type === 'process') return { ok: false, error: 'not-cuttable' }
  const clipboard = snapshotOf(data, ref, null)
  if (clipboard === undefined) return { ok: false, error: 'not-found' }
  return { ok: true, value: { ...removed(data, ref, item), clipboard: { ...clipboard, mode: 'cut' } } }
}

/** Clear: what the popup's delete does. A running or paused Stint stays. */
export function applyClear(data: ItemsState, ref: DayRef): Result<ItemsState, MoveError> {
  const item = lookupItem(data, ref)
  if (item === undefined || item.type === 'goal') return { ok: false, error: 'not-found' }
  if (item.type === 'stint' && item.status !== 'finished') return { ok: false, error: 'live-stint' }
  return { ok: true, value: removed(data, ref, item) }
}

/** The start a paste lands on: the target's, or the item's own; a block is moved earlier so it ends by 24:00. */
function pasteStart(item: Item, target: PasteTarget): Minutes {
  const start = target.startMin ?? startMinOf(item) ?? 0
  const length = lengthOf(item)
  return Math.max(0, Math.min(start, length === null ? DAY_END - STEP : DAY_END - length))
}

/** A plain open task standing in for a routine copy. */
function taskFromRoutine(copy: RoutineItem, id: string, date: DateKey, startMin: Minutes, order: number): TaskItem {
  return { type: 'task', id, order, projectId: copy.projectId, placement: { kind: 'day', date }, text: copy.text, done: false, startMin }
}

/** The new items a copy paste adds, and the id of the one that shows on the grid. */
function buildCopy(
  data: ItemsState,
  clipboard: Clipboard,
  date: DateKey,
  startMin: Minutes,
  newId: () => string,
): { readonly added: readonly Item[]; readonly id: string } {
  const { item } = clipboard
  const id = newId()
  const order = nextOrderOn(data.items, date)
  const placement = { kind: 'day', date } as const
  switch (item.type) {
    case 'task':
      return { id, added: [{ ...item, id, order, placement, startMin, done: false }] }
    case 'note':
      return { id, added: [{ ...item, id, order, placement, startMin }] }
    case 'reminder':
      return { id, added: [{ ...item, id, order, placement, startMin }] }
    case 'event': {
      const length = item.endMin - item.startMin
      const event: EventItem = { ...item, id, order, placement, startMin, endMin: startMin + length, repeat: null }
      return { id, added: [event] }
    }
    case 'routine':
      return { id, added: [taskFromRoutine(item, id, date, startMin, order)] }
    case 'process':
      return {
        id,
        added: [{ ...item, id, order, placement, startMin, progress: 0, doneOn: null, pauses: [], rank: null }],
      }
    case 'stint': {
      const length = (item.endMin ?? startMin + STEP) - item.startMin
      const stint: StintItem = {
        ...item, id, order, placement, startMin, endMin: startMin + length, focusedMin: 0, status: 'finished',
      }
      const tasks = clipboard.tasks.map(
        (task): TaskItem => ({ ...task, id: newId(), done: false, placement: { kind: 'stint', stintId: id }, startMin: null }),
      )
      return { id, added: [stint, ...tasks] }
    }
    case 'goal':
      return { id, added: [] }
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}

/** The ref of the stored item or event copy a cut came from, as `applyMove` finds it. */
function fromRef(item: Item, fromDate: DateKey): DayRef {
  if (item.type === 'event' && item.placement.date !== fromDate) return { date: fromDate, id: eventCopyId(item.id, fromDate) }
  return { date: fromDate, id: item.id }
}

/** Whether the rule behind a cut routine copy still schedules its date (the copy itself was skipped by the cut). */
function ruleStillCovers(data: ItemsState, copy: RoutineItem): boolean {
  const rule = data.rules.find((candidate) => candidate.id === copy.ruleId)
  return rule !== undefined && isRoutineScheduled({ ...rule, skip: rule.skip.filter((date) => date !== copy.ruleDate) }, copy.ruleDate)
}

/**
 * Paste. A copy adds a new item (a task not done, a routine copy as a plain task, a repeating event as a one off, a
 * Stint as a finished planned one, a process at 0%). The first paste of a cut puts the item back as a move and leaves
 * a copy on the clipboard.
 */
export function applyPaste(
  data: ItemsState,
  clipboard: Clipboard,
  target: PasteTarget,
  today: DateKey,
  newId: () => string,
): Result<ItemsState & { readonly clipboard: Clipboard; readonly ref: DayRef }, MoveError> {
  const { item } = clipboard
  const startMin = pasteStart(item, target)
  if (clipboard.mode === 'cut') {
    const back = { ...clipboard, mode: 'copy' as const }
    if (item.type === 'routine') {
      if (ruleStillCovers(data, item)) {
        const moved = moveRoutineCopy(data.rules, data.items, item, { date: target.date, startMin })
        return { ok: true, value: { ...moved, clipboard: back, ref: { date: target.date, id: item.id } } }
      }
    } else {
      const restored: ItemsState = { rules: data.rules, items: [...data.items, item, ...clipboard.tasks] }
      const moved = applyMove(restored, fromRef(item, clipboard.fromDate), { date: target.date, startMin }, today)
      if (!moved.ok) return moved
      return { ok: true, value: { items: moved.value.items, rules: moved.value.rules, ref: moved.value.ref, clipboard: back } }
    }
  }
  const { added, id } = buildCopy(data, clipboard, target.date, startMin, newId)
  const next = clipboard.mode === 'cut' ? { ...clipboard, mode: 'copy' as const } : clipboard
  return { ok: true, value: { items: [...data.items, ...added], rules: data.rules, clipboard: next, ref: { date: target.date, id } } }
}

/** What the context menu enables (spec 0015 AC-10); `item` is undefined on empty space. */
export function itemMenuState(item: Item | undefined, clipboard: Clipboard | null): ItemMenuState {
  const paste = clipboard !== null
  if (item === undefined || item.type === 'goal') return { copy: false, cut: false, paste, clear: false }
  if (item.type === 'stint' && item.status !== 'finished') return { copy: true, cut: false, paste: false, clear: false }
  return { copy: true, cut: item.type !== 'process', paste, clear: true }
}
