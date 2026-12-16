import { itemTypeLabel, startMinOf, type Item, type Project } from '@/data'
import { formatMinutes } from '@/lib/dates'
import { richTextToPlain } from '@/lib/rich-text'
import type { CalendarTint } from '@/ui/calendar-item'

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

/** What a live Stint is doing, for its accessible name. */
export type LiveState = 'running' | 'paused' | undefined

function joined(parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(', ')
}

/** The name a screen reader hears for an item: type, title, time, state and project, parts left out when they do not apply. */
export function itemAccessibleName(item: Item, projectName: string | undefined, live: LiveState): string {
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
      const title = spokenTitle(item.title)
      if (item.endMin === null)
        return joined([type, title, `from ${formatMinutes(item.startMin)}`, live ?? item.status, project])
      return joined([type, title, `${formatMinutes(item.startMin)} to ${formatMinutes(item.endMin)}`, project])
    }
    case 'task':
      return joined([type, spokenTitle(item.text), time, item.done && 'done', project])
    case 'routine':
      return joined([type, spokenTitle(item.text), time, item.done && 'done', item.repeat, project])
    case 'process':
      return joined([type, spokenTitle(item.text), time, `${item.progress}%`, project])
    case 'note':
      return joined([type, spokenTitle(item.title), time, project])
    case 'reminder':
      return joined([type, spokenTitle(item.text), time, project])
    case 'goal':
      return joined([type, spokenTitle(item.text), item.done && 'done', project])
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}
