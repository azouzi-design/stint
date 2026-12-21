import { snapResizeEnd } from '@/lib/time-grid'
import type { DateKey, Minutes } from '@/lib/dates'
import { nextOrderOn } from './create'
import { findEventSeries, shiftSeries } from './events'
import type { DayRef, MoveError, MoveTarget, Result } from './move-types'
import { moveProcess } from './processes'
import { findRoutineCopy, moveRoutineCopy } from './routines'
import type { ItemsState } from './selectors'
import type { DayPlacement, EventItem, Item, ReminderItem, NoteItem, StintItem, TaskItem } from './types'

export type { DayRef, MoveError, MoveTarget, PasteTarget, Result } from './move-types'
export { moveErrorMessage } from './move-types'

const DAY_END = 1440

/** The result of a move: new arrays (the same ones when nothing changed) and where the item shows now. */
export interface Moved extends ItemsState {
  readonly ref: DayRef
}

/** An item that sits on a day at a time. */
type TimedItem = EventItem | StintItem | TaskItem | NoteItem | ReminderItem

/** The start that keeps a block of `length` inside its day. */
function keepInDay(startMin: Minutes, length: number | null): Minutes {
  return Math.max(0, Math.min(startMin, length === null ? DAY_END - 15 : DAY_END - length))
}

const replace = (items: readonly Item[], current: Item, next: Item): readonly Item[] =>
  items.map((item) => (item === current ? next : item))

/** The item a ref names as the grid shows it: stored, a routine copy or an event copy. */
export function lookupItem(data: ItemsState, ref: DayRef): Item | undefined {
  const stored = data.items.find((item) => item.id === ref.id)
  if (stored !== undefined) return stored.placement.kind === 'day' || stored.type === 'process' ? stored : undefined
  const copy = findRoutineCopy(data.rules, data.items, ref.id)
  if (copy !== undefined) return copy
  const series = findEventSeries(data.items, ref.id)
  return series === undefined ? undefined : { ...series, id: ref.id, placement: { kind: 'day', date: ref.date } }
}

/** The length of a block (event, finished Stint), or null for a row. */
function blockLength(item: Item): number | null {
  if (item.type === 'event') return item.endMin - item.startMin
  if (item.type === 'stint' && item.endMin !== null) return item.endMin - item.startMin
  return null
}

/** Moves a timed item to a day and start: a day change gives it the last order of the new day. */
function moveTimed(data: ItemsState, current: TimedItem, ref: DayRef, target: MoveTarget): Moved {
  if (current.placement.kind !== 'day' || current.startMin === null) return { ...data, ref }
  const length = blockLength(current)
  const startMin = keepInDay(target.startMin, length)
  const dayChanged = current.placement.date !== target.date
  if (!dayChanged && current.startMin === startMin) return { ...data, ref }
  const placement: DayPlacement = { kind: 'day', date: target.date }
  const next = {
    ...current,
    placement,
    startMin,
    ...(length !== null && current.type !== 'task' ? { endMin: startMin + length } : {}),
    ...(dayChanged && length === null ? { order: nextOrderOn(data.items, target.date) } : {}),
  } as TimedItem
  return { items: replace(data.items, current, next), rules: data.rules, ref: { date: target.date, id: ref.id } }
}

/**
 * Moves one item to a day and start (the start already snapped). Plain items change `placement.date` and `startMin`, a
 * block keeps its length; a routine copy, an event copy (the whole series) and a process follow their own rules.
 */
export function applyMove(data: ItemsState, ref: DayRef, target: MoveTarget, today: DateKey): Result<Moved, MoveError> {
  const item = lookupItem(data, ref)
  if (item === undefined) return { ok: false, error: 'not-found' }
  switch (item.type) {
    case 'goal':
      return { ok: false, error: 'not-found' }
    case 'stint':
      return item.status === 'finished' && item.endMin !== null
        ? { ok: true, value: moveTimed(data, item, ref, target) }
        : { ok: false, error: 'live-stint' }
    case 'event': {
      if (item.repeat === null) return { ok: true, value: moveTimed(data, item, ref, target) }
      const series = findEventSeries(data.items, ref.id)
      if (series === undefined) return { ok: false, error: 'not-found' }
      const length = series.endMin - series.startMin
      const startMin = keepInDay(target.startMin, length)
      if (target.date === ref.date && startMin === series.startMin) return { ok: true, value: { ...data, ref } }
      const shifted = shiftSeries(series, ref.date, { date: target.date, startMin }, startMin + length)
      return {
        ok: true,
        value: { items: replace(data.items, series, shifted.event), rules: data.rules, ref: { date: target.date, id: shifted.id } },
      }
    }
    case 'task':
    case 'note':
    case 'reminder':
      return { ok: true, value: moveTimed(data, item, ref, target) }
    case 'routine': {
      const startMin = keepInDay(target.startMin, null)
      if (target.date === item.placement.date && startMin === item.startMin) return { ok: true, value: { ...data, ref } }
      const moved = moveRoutineCopy(data.rules, data.items, item, { date: target.date, startMin })
      return { ok: true, value: { ...moved, ref: { date: target.date, id: item.id } } }
    }
    case 'process': {
      const stored = data.items.find((candidate) => candidate === item)
      if (stored === undefined) return { ok: false, error: 'not-found' }
      const result = moveProcess(item, ref.date, { date: target.date, startMin: keepInDay(target.startMin, null) }, today)
      if (!result.ok) return result
      if (result.value === item) return { ok: true, value: { ...data, ref } }
      return {
        ok: true,
        value: { items: replace(data.items, item, result.value), rules: data.rules, ref: { date: target.date, id: item.id } },
      }
    }
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}

/**
 * Changes the end of an event (its series, for a copy) or a finished Stint, clamped to 15 minutes after the start and
 * 24:00. A finished Stint's focused time drops to the new length when it is longer.
 */
export function applyResize(data: ItemsState, ref: DayRef, endMin: Minutes): Result<ItemsState, MoveError> {
  const item = lookupItem(data, ref)
  if (item === undefined) return { ok: false, error: 'not-found' }
  if (item.type === 'stint') {
    if (item.status !== 'finished' || item.endMin === null) return { ok: false, error: 'live-stint' }
    const end = snapResizeEnd(item.startMin, endMin)
    if (end === item.endMin) return { ok: true, value: data }
    const next: StintItem = { ...item, endMin: end, focusedMin: Math.min(item.focusedMin, end - item.startMin) }
    return { ok: true, value: { items: replace(data.items, item, next), rules: data.rules } }
  }
  if (item.type !== 'event') return { ok: false, error: 'not-resizable' }
  const series = findEventSeries(data.items, ref.id)
  if (series === undefined) return { ok: false, error: 'not-found' }
  const end = snapResizeEnd(series.startMin, endMin)
  if (end === series.endMin) return { ok: true, value: data }
  return { ok: true, value: { items: replace(data.items, series, { ...series, endMin: end }), rules: data.rules } }
}
