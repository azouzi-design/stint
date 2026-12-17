import { addDaysToKey, eachDateKey, isDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { richTextToPlain } from '@/lib/rich-text'
import { isRepeatDay } from './repeat'
import type { EventItem, Item } from './types'

/** The fields an event edit may change. */
export type EventPatch = Partial<
  Pick<EventItem, 'title' | 'link' | 'notes' | 'projectId' | 'startMin' | 'endMin' | 'repeat'>
>

const DAY_END_MIN = 1440
const MIN_LENGTH_MIN = 15

/** The id of one repeat copy: `<eventId>:<date>`. A stored event id never holds a `:`. */
export function eventCopyId(eventId: string, date: DateKey): string {
  return `${eventId}:${date}`
}

/** The series id in a copy id, or the id itself for a stored one. */
export function eventSeriesId(id: string): string {
  const split = id.lastIndexOf(':')
  return split === -1 ? id : id.slice(0, split)
}

/** True when the series has a copy on `date`: only days after the event's own date. */
function hasCopyOn(event: EventItem, date: DateKey): boolean {
  return event.repeat !== null && date > event.placement.date && isRepeatDay(event.repeat, event.placement.date, date)
}

function copyOn(event: EventItem, date: DateKey): EventItem {
  return { ...event, id: eventCopyId(event.id, date), placement: { kind: 'day', date } }
}

/** The copies of every repeating event that fall between `from` and `to` (both included). */
export function eventCopies(items: readonly Item[], from: DateKey, to: DateKey): readonly EventItem[] {
  const repeating = items.filter((item): item is EventItem => item.type === 'event' && item.repeat !== null)
  if (repeating.length === 0) return []
  const dates = eachDateKey(from, to)
  return repeating.flatMap((event) => dates.filter((date) => hasCopyOn(event, date)).map((date) => copyOn(event, date)))
}

/** The stored event behind its own id or behind a scheduled copy id; undefined for anything else. */
export function findEventSeries(items: readonly Item[], id: string): EventItem | undefined {
  const split = id.lastIndexOf(':')
  const seriesId = eventSeriesId(id)
  const found = items.find((item): item is EventItem => item.type === 'event' && item.id === seriesId)
  if (found === undefined || split === -1) return found
  const date = id.slice(split + 1)
  return isDateKey(date) && hasCopyOn(found, date) ? found : undefined
}

/** The copy an id names, as it stands in the grid; undefined when the id is not a scheduled copy. */
export function findEventCopy(items: readonly Item[], id: string): EventItem | undefined {
  const split = id.lastIndexOf(':')
  if (split === -1) return undefined
  const series = findEventSeries(items, id)
  return series === undefined ? undefined : copyOn(series, id.slice(split + 1))
}

function clamp(value: Minutes, low: Minutes, high: Minutes): Minutes {
  return Math.min(high, Math.max(low, value))
}

/**
 * The event with a patch applied: the link trimmed (empty is null), notes with no text null, and the times kept
 * inside one day, at least 15 minutes apart. Returns the same object when nothing changes.
 */
export function applyEventPatch(event: EventItem, patch: EventPatch): EventItem {
  const merged = { ...event, ...patch }
  const startMin = clamp(merged.startMin, 0, DAY_END_MIN - MIN_LENGTH_MIN)
  const next: EventItem = {
    ...merged,
    link: merged.link === null ? null : merged.link.trim() || null,
    notes: richTextToPlain(merged.notes) === '' ? null : merged.notes,
    startMin,
    endMin: clamp(merged.endMin, startMin + MIN_LENGTH_MIN, DAY_END_MIN),
  }
  const changed = (Object.keys(next) as (keyof EventItem)[]).some((key) => next[key] !== event[key])
  return changed ? next : event
}

const dayNumber = (key: DateKey) => Math.round(Date.parse(`${key}T00:00:00Z`) / 86_400_000)

/**
 * The series moved to new times, and by as many days as the dragged copy moved (`fromDate` to `target.date`): a weekly
 * event moves weekday, a monthly one day of month, a daily one starts later. The new id of the copy now on the target
 * day comes back too.
 */
export function shiftSeries(
  event: EventItem,
  fromDate: DateKey,
  target: { readonly date: DateKey; readonly startMin: Minutes },
  endMin: Minutes,
): { readonly event: EventItem; readonly id: string } {
  const days = dayNumber(target.date) - dayNumber(fromDate)
  const moved = addDaysToKey(event.placement.date, days)
  const next: EventItem = { ...event, placement: { kind: 'day', date: moved }, startMin: target.startMin, endMin }
  return { event: next, id: moved === target.date ? event.id : eventCopyId(event.id, target.date) }
}
