import {
  itemTypeLabel,
  startMinOf,
  type Item,
  type Project,
  type RepeatKind,
  type StintItem,
  type TaskCounts,
} from '@/data'
import { formatLength, formatMinutes } from '@/lib/dates'
import { richTextToPlain } from '@/lib/rich-text'
import type { CalendarTint, CalendarTone, RowChip } from '@/ui/calendar-item'

/** Which icon a calendar item shows; the grid maps each key to a component. */
export type ItemIconKey =
  'stint' | 'event' | 'task-open' | 'task-done' | 'process-running' | 'process-done' | 'note' | 'reminder' | 'goal'

/** How an item is drawn: a block as tall as its length, a 20 tall row, or a 40 tall note. */
export type ItemKind = 'block' | 'row' | 'note'

export interface CalendarItemView {
  readonly icon: ItemIconKey
  readonly title: string
  readonly isUntitled: boolean
  readonly tint: CalendarTint
  readonly kind: ItemKind
  /** A note's body as one plain line; undefined for every other item. */
  readonly bodyLine: string | undefined
}

/** The fill for an item's project: its color, or `muted` with no project or a deleted one. */
export function tintOf(projectId: string | null, projects: ReadonlyMap<string, Project>): CalendarTint {
  const project = projectId === null ? undefined : projects.get(projectId)
  return project === undefined || project.deleted ? 'muted' : project.colorKey
}

function titled(title: string | null): Pick<CalendarItemView, 'title' | 'isUntitled'> {
  const text = title ?? ''
  return { title: text, isUntitled: text.trim() === '' }
}

/** The title part of an accessible name: `untitled` for exactly the titles the base look draws as untitled. */
function spokenTitle(title: string | null): string {
  const view = titled(title)
  return view.isUntitled ? 'untitled' : view.title
}

/** Maps an item to what the base look needs; an exhaustive switch, so a new item type must be handled here. */
export function calendarItemView(item: Item, projects: ReadonlyMap<string, Project>): CalendarItemView {
  const tint = tintOf(item.projectId, projects)
  switch (item.type) {
    case 'event':
      return {
        icon: 'event',
        ...titled(item.title),
        tint,
        kind: 'block',
        bodyLine: undefined,
      }
    case 'stint':
      return {
        icon: 'stint',
        ...titled(item.title),
        tint,
        kind: 'block',
        bodyLine: undefined,
      }
    case 'task':
      return {
        icon: item.done ? 'task-done' : 'task-open',
        ...titled(item.text),
        tint,
        kind: 'row',
        bodyLine: undefined,
      }
    case 'routine':
      return {
        icon: item.done ? 'task-done' : 'task-open',
        ...titled(item.text),
        tint,
        kind: 'row',
        bodyLine: undefined,
      }
    case 'process':
      return {
        icon: item.progress >= 100 ? 'process-done' : 'process-running',
        ...titled(item.text),
        tint,
        kind: 'row',
        bodyLine: undefined,
      }
    case 'reminder':
      return {
        icon: 'reminder',
        ...titled(item.text),
        // A blank reminder reads `Reminder`, still in the untitled look.
        ...(item.text.trim() === '' ? { title: 'Reminder' } : {}),
        tint,
        kind: 'row',
        bodyLine: undefined,
      }
    case 'note':
      return {
        icon: 'note',
        ...titled(item.title),
        tint,
        kind: 'note',
        bodyLine: richTextToPlain(item.body),
      }
    case 'goal':
      return {
        icon: 'goal',
        ...titled(item.text),
        tint,
        kind: 'row',
        bodyLine: undefined,
      }
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}

/** What a compact row shows besides its icon and title. */
export interface RowFacts {
  /** Set for a task or routine: they are the ones you check off. */
  readonly check: 'open' | 'done' | undefined
  /** Strikes the title through. */
  readonly done: boolean
  readonly chips: readonly RowChip[]
  /** A reminder's time. */
  readonly timeLabel: string | undefined
  /** The state parts of the accessible name, in order. */
  readonly spoken: readonly string[]
}

const PLAIN_ROW: RowFacts = { check: undefined, done: false, chips: [], timeLabel: undefined, spoken: [] }

function repeatLetter(repeat: RepeatKind): 'D' | 'W' | 'M' {
  switch (repeat) {
    case 'daily':
      return 'D'
    case 'weekly':
      return 'W'
    case 'monthly':
      return 'M'
    default: {
      const unreachable: never = repeat
      return unreachable
    }
  }
}

function checkable(done: boolean): Pick<RowFacts, 'check' | 'done'> {
  return { check: done ? 'done' : 'open', done }
}

const BELL: readonly RowChip[] = [{ kind: 'bell' }]

/** The one producer of a row's checkbox, chips, time and spoken state, so the row and its name cannot disagree. */
export function rowFacts(item: Item): RowFacts {
  switch (item.type) {
    case 'task':
      return { ...PLAIN_ROW, ...checkable(item.done), spoken: item.done ? ['done'] : [] }
    case 'routine':
      return {
        ...PLAIN_ROW,
        ...checkable(item.done),
        chips: [{ kind: 'repeat', letter: repeatLetter(item.repeat) }, ...(item.remind ? BELL : [])],
        spoken: [...(item.done ? ['done'] : []), item.repeat, ...(item.remind ? ['reminder on'] : [])],
      }
    case 'process': {
      const done = item.progress >= 100
      const percent = `${item.progress}%`
      return {
        ...PLAIN_ROW,
        done,
        chips: [{ kind: 'percent', label: percent }, ...(item.remind ? BELL : [])],
        spoken: [percent, ...(done ? ['done'] : []), ...(item.remind ? ['reminder on'] : [])],
      }
    }
    case 'reminder':
      return { ...PLAIN_ROW, timeLabel: formatMinutes(item.startMin) }
    case 'event':
    case 'stint':
    case 'note':
    case 'goal':
      return PLAIN_ROW
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}

/** The live timer's numbers for a running or paused Stint. */
export interface LiveFocus {
  readonly focusedMin: number
  /** Null with no timecap. */
  readonly plannedMin: number | null
}

/** How a Stint looks and what its focused time and tasks read as; a part is undefined when it does not apply. */
export interface StintFacts {
  readonly tone: CalendarTone
  readonly focusedLabel: string | undefined
  readonly focusedSpoken: string | undefined
  readonly tasksLabel: string | undefined
  readonly tasksSpoken: string | undefined
}

function toneOf(status: StintItem['status']): CalendarTone {
  switch (status) {
    case 'finished':
      return 'default'
    case 'running':
      return 'running'
    case 'paused':
      return 'paused'
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

function focusedTexts(item: StintItem, live: LiveFocus | undefined): Pick<StintFacts, 'focusedLabel' | 'focusedSpoken'> {
  if (item.status === 'finished') {
    if (item.focusedMin <= 0) return { focusedLabel: undefined, focusedSpoken: undefined }
    const focused = formatLength(item.focusedMin)
    return { focusedLabel: focused, focusedSpoken: `${focused} focused` }
  }
  if (live === undefined) return { focusedLabel: undefined, focusedSpoken: undefined }
  const focused = formatLength(live.focusedMin)
  if (live.plannedMin === null) return { focusedLabel: focused, focusedSpoken: `${focused} focused` }
  const planned = formatLength(live.plannedMin)
  return { focusedLabel: `${focused}/${planned}`, focusedSpoken: `${focused} of ${planned} focused` }
}

/** The one producer of a Stint's labels, for its block, month row, accessible name and popup. `live` only counts while it is not finished. */
export function stintFacts(item: StintItem, counts: TaskCounts | undefined, live?: LiveFocus): StintFacts {
  const tasks = counts === undefined || counts.total === 0 ? undefined : counts
  return {
    tone: toneOf(item.status),
    ...focusedTexts(item, live),
    tasksLabel: tasks === undefined ? undefined : `${tasks.done}/${tasks.total}`,
    tasksSpoken: tasks === undefined ? undefined : `${tasks.done} of ${tasks.total} tasks done`,
  }
}

function joined(parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(', ')
}

/**
 * The name a screen reader hears for an item: type, title, time, state and project, parts left out when they do not
 * apply. A Stint also says its focused time and tasks, from its `stintFacts`.
 */
export function itemAccessibleName(item: Item, projectName: string | undefined, stint?: StintFacts): string {
  const type = itemTypeLabel(item.type)
  const project = projectName
  const start = startMinOf(item)
  const time = start === null ? undefined : formatMinutes(start)
  switch (item.type) {
    case 'event':
      return joined([
        type,
        spokenTitle(item.title),
        `${formatMinutes(item.startMin)} to ${formatMinutes(item.endMin)}`,
        project,
      ])
    case 'stint': {
      const live = item.endMin === null
      return joined([
        type,
        spokenTitle(item.title),
        item.endMin === null
          ? `from ${formatMinutes(item.startMin)}`
          : `${formatMinutes(item.startMin)} to ${formatMinutes(item.endMin)}`,
        live && item.status,
        stint?.focusedSpoken,
        stint?.tasksSpoken,
        project,
      ])
    }
    case 'task':
    case 'routine':
    case 'process':
      return joined([type, spokenTitle(item.text), time, ...rowFacts(item).spoken, project])
    case 'note':
      return joined([type, spokenTitle(item.title), time, project])
    case 'reminder':
      // A blank message is left out: the name is already `Reminder` and its time.
      return joined([type, item.text.trim() !== '' && item.text, time, project])
    case 'goal':
      return joined([type, spokenTitle(item.text), item.done && 'done', project])
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}

/**
 * The data attributes the drag controller reads off an item's button (spec 0015): its start, the length of a block,
 * whether it can move (a running or paused Stint cannot) and whether it can be stretched (events and finished Stints).
 */
export function dragFacts(item: Item): Readonly<Record<string, string>> {
  const start = startMinOf(item)
  const live = item.type === 'stint' && item.status !== 'finished'
  const block = item.type === 'event' || (item.type === 'stint' && item.endMin !== null)
  return {
    'data-start': start === null ? '' : String(start),
    'data-length': block && start !== null && item.endMin !== null ? String(item.endMin - start) : '',
    'data-movable': String(start !== null && !live),
    'data-resizable': String(block && !live),
  }
}
