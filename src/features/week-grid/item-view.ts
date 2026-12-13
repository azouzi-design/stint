import type { Item, Project } from '@/data'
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
