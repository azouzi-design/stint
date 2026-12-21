import { eachDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { eventCopies, findEventCopy } from './events'
import { isProcessShownOn } from './processes'
import { findRoutineCopy, routineCopies } from './routines'
import type {
  Item,
  LiveStint,
  NoteItem,
  PlanScope,
  ProcessItem,
  RoutineRule,
  StintClock,
  StintItem,
  TaskItem,
} from './types'

/** The part of the data store the selectors read. */
export interface ItemsState {
  readonly items: readonly Item[]
  readonly rules: readonly RoutineRule[]
}

const UNRANKED = Number.MAX_SAFE_INTEGER

/** The start minute of any item that has one; null for backlog tasks, a Stint's tasks, Plan notes and goals. */
export function startMinOf(item: Item): Minutes | null {
  return 'startMin' in item ? item.startMin : null
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Orders one day: by start minute, then processes after other items and ranked
 * before unranked (then by start date), then by `order`, then by `id`.
 */
export function compareDayItems(a: Item, b: Item): number {
  const byStart = (startMinOf(a) ?? 0) - (startMinOf(b) ?? 0)
  if (byStart !== 0) return byStart
  const aProcess = a.type === 'process'
  const bProcess = b.type === 'process'
  if (aProcess !== bProcess) return aProcess ? 1 : -1
  if (a.type === 'process' && b.type === 'process') {
    const byRank = (a.rank ?? UNRANKED) - (b.rank ?? UNRANKED)
    if (byRank !== 0) return byRank
    const byDate = compareText(a.placement.date, b.placement.date)
    if (byDate !== 0) return byDate
  }
  return a.order - b.order || compareText(a.id, b.id)
}

function isProcess(item: Item): item is ProcessItem {
  return item.type === 'process'
}

/**
 * Every day from `from` to `to` mapped to its items: stored day items, generated routine copies and
 * the processes that show that day, each day sorted by `compareDayItems`. Days without items map to an empty list.
 */
export function selectItemsInRange(
  state: ItemsState,
  from: DateKey,
  to: DateKey,
  today: DateKey,
): ReadonlyMap<DateKey, readonly Item[]> {
  const copies = state.rules.flatMap((rule) => routineCopies(rule, state.items, from, to))
  const repeats = eventCopies(state.items, from, to)
  const processes = state.items.filter(isProcess)
  const plain = state.items.filter(
    (item) => item.placement.kind === 'day' && item.type !== 'process' && item.type !== 'routine',
  )
  return new Map(
    eachDateKey(from, to).map((date): [DateKey, readonly Item[]] => [
      date,
      [
        ...plain.filter((item) => item.placement.kind === 'day' && item.placement.date === date),
        ...processes.filter((process) => isProcessShownOn(process, date, today)),
        ...copies.filter((copy) => copy.placement.date === date),
        ...repeats.filter((copy) => copy.placement.date === date),
      ].sort(compareDayItems),
    ]),
  )
}

/** One item by id; a routine copy or event copy id also resolves through its rule or series. */
export function selectItem(state: ItemsState, id: string): Item | undefined {
  return (
    state.items.find((item) => item.id === id) ??
    findRoutineCopy(state.rules, state.items, id) ??
    findEventCopy(state.items, id)
  )
}

const SECTION_ORDER = { goals: 0, notes: 1, backlog: 2 } as const

/** The goals, notes and backlog of one week (key is its Monday) or month (key is 'yyyy-MM'), by section then order. */
export function selectPlanItems(state: ItemsState, scope: PlanScope, key: string): readonly Item[] {
  return state.items
    .filter((item) => item.placement.kind === 'plan' && item.placement.scope === scope && item.placement.key === key)
    .sort((a, b) => {
      const sectionOf = (item: Item) => (item.placement.kind === 'plan' ? SECTION_ORDER[item.placement.section] : 0)
      return sectionOf(a) - sectionOf(b) || a.order - b.order || compareText(a.id, b.id)
    })
}

/** The tasks inside one Stint, by order. */
export function selectStintTasks(state: ItemsState, stintId: string): readonly TaskItem[] {
  return state.items
    .filter(
      (item): item is TaskItem =>
        item.type === 'task' && item.placement.kind === 'stint' && item.placement.stintId === stintId,
    )
    .sort((a, b) => a.order - b.order || compareText(a.id, b.id))
}

/** The day a note belongs to; a Plan note counts as the first day of its week or month. */
export function noteDate(note: NoteItem): DateKey {
  switch (note.placement.kind) {
    case 'day':
      return note.placement.date
    case 'plan':
      return note.placement.scope === 'week' ? note.placement.key : `${note.placement.key}-01`
    default: {
      const unreachable: never = note.placement
      return unreachable
    }
  }
}

/** Every note, newest day first (then later start, then order, then id). */
export function selectNotes(state: ItemsState): readonly NoteItem[] {
  return state.items
    .filter((item): item is NoteItem => item.type === 'note')
    .sort(
      (a, b) =>
        compareText(noteDate(b), noteDate(a)) ||
        (b.startMin ?? -1) - (a.startMin ?? -1) ||
        a.order - b.order ||
        compareText(a.id, b.id),
    )
}

/** The running or paused Stint with its clock; undefined when there is none or its clock is missing. */
export function selectStint(state: ItemsState, clock: StintClock | null): LiveStint | undefined {
  if (clock === null) return undefined
  const item = state.items.find(
    (candidate): candidate is StintItem =>
      candidate.type === 'stint' && candidate.id === clock.stintId && candidate.status !== 'finished',
  )
  return item === undefined ? undefined : { item, clock }
}
