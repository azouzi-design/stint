import { format } from 'date-fns'
import { itemTypeLabel, startMinOf, type Item } from '@/data'
import { formatMinutes, parseDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { minuteToY } from '@/lib/time-grid'

/** The day header text: `Mon 12`. */
export function dayHeaderLabel(date: DateKey): string {
  return format(parseDateKey(date), 'EEE d')
}

/** The full date a screen reader hears for a day: `Monday 14 December`. */
export function dayFullLabel(date: DateKey): string {
  return format(parseDateKey(date), 'EEEE d MMMM')
}

/** True when an hour label is within 16 px of the now line, so the bold time label can take its place. */
export function nowLabelHides(hour: number, nowMinute: Minutes): boolean {
  return Math.abs(minuteToY(hour * 60) - minuteToY(nowMinute)) < 16
}

/** The hour labels `00:00` to `23:00`. */
export const HOUR_LABELS: readonly string[] = Array.from({ length: 24 }, (_, hour) => formatMinutes(hour * 60))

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
        item.title || 'untitled',
        `${formatMinutes(item.startMin)} to ${formatMinutes(item.endMin)}`,
        project,
      ])
    case 'stint': {
      const title = item.title === null || item.title === '' ? 'untitled' : item.title
      if (item.endMin === null)
        return joined([type, title, `from ${formatMinutes(item.startMin)}`, live ?? item.status, project])
      return joined([type, title, `${formatMinutes(item.startMin)} to ${formatMinutes(item.endMin)}`, project])
    }
    case 'task':
      return joined([type, item.text || 'untitled', time, item.done && 'done', project])
    case 'routine':
      return joined([type, item.text || 'untitled', time, item.done && 'done', item.repeat, project])
    case 'process':
      return joined([type, item.text || 'untitled', time, `${item.progress}%`, project])
    case 'note':
      return joined([type, item.title || 'untitled', time, project])
    case 'reminder':
      return joined([type, item.text || 'untitled', time, project])
    case 'goal':
      return joined([type, item.text || 'untitled', item.done && 'done', project])
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
}
