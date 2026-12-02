// Calendar items that open a details popup when clicked (instead of being edited in the row).
import { addDays, format, parseISO } from 'date-fns'
import { containerDate } from './routines'
import type { Item, ProcessItem, Repeat, RoutineItem } from '../types'

export const hasDetails = (item: Item) => item.type === 'note' || item.type === 'event' || item.type === 'session'

/** Container of a focus session's own tasks. */
export const sessionTasksKey = (sessionId: string) => `session:${sessionId}`

/** A note's row shows only its first sentence (the popup has the whole text). */
export function firstSentence(text: string): string {
  const line = text.trim().split('\n')[0].trim()
  return line.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? line
}

/** Finished things go to the bottom of their list. Display only: unchecking puts one back where it was. */
export const sinkDone = <T>(list: T[], done: (x: T) => boolean): T[] => [...list.filter((x) => !done(x)), ...list.filter(done)]
export const isDone = (i: Item) => 'done' in i && i.done

// ─── Routine groups ────────────────────────────────────────────────────
// A day shows its routine copies as one row per repeat (monthly, then weekly, then daily);
// the row's popup lists them. The row counts as finished once all of them are.

export const ROUTINE_ORDER: Repeat[] = ['monthly', 'weekly', 'daily']
export const ROUTINE_LABEL: Record<Repeat, string> = { daily: 'Daily routine', weekly: 'Weekly routine', monthly: 'Monthly routine' }

/** Id of a routine group's popup (detailsFor). */
export const routineGroupId = (container: string, repeat: Repeat) => `routines:${container}:${repeat}`
/** 'routines:day:2026-11-18:daily' → { container: 'day:2026-11-18', repeat: 'daily' } */
export function parseRoutineGroupId(id: string): { container: string; repeat: Repeat } {
  const parts = id.split(':')
  return { container: parts.slice(1, -1).join(':'), repeat: parts.at(-1) as Repeat }
}

/** A day's routine copies, grouped by repeat in display order (empty groups left out). */
export function routineGroups(items: Item[]): { repeat: Repeat; tasks: RoutineItem[] }[] {
  const routines = items.filter((i): i is RoutineItem => i.type === 'routine')
  return ROUTINE_ORDER.map((repeat) => ({ repeat, tasks: routines.filter((r) => r.repeat === repeat) })).filter((g) => g.tasks.length)
}

// ─── Processes ─────────────────────────────────────────────────────────

export const processGroupId = (container: string) => `processes:${container}`
export const today = () => format(new Date(), 'yyyy-MM-dd')

/** Processes shown on a day, paused ones included (see pausedOn): started on or before it, and not finished
 *  before it. Open ones carry over up to today (not into the future, except on the day they start or resume). */
export function processesOn(items: Item[], date: string, now = today()): ProcessItem[] {
  return items
    .filter((i): i is ProcessItem => {
      if (i.type !== 'process') return false
      const start = containerDate(i.container)
      if (!start || start > date) return false
      if (i.doneOn) return date <= i.doneOn
      if (date <= now) return true
      return !pausedOn(i, date) && (date === start || !!i.pauses?.some((x) => x.to === date))
    })
    .sort(byRank)
}

const byRank = (a: ProcessItem, b: ProcessItem) =>
  (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER) ||
  a.container.localeCompare(b.container) ||
  a.order - b.order

export const pausedOn = (p: ProcessItem, date: string) => !!p.pauses?.some((x) => x.from <= date && (!x.to || date < x.to))

/** The pause covering `date` or still to come (what a line says about it). */
export const pauseAfter = (p: ProcessItem, date: string) => p.pauses?.find((x) => !x.to || date < x.to)

const nextDay = (date: string) => format(addDays(parseISO(date), 1), 'yyyy-MM-dd')

/** Pauses rewritten from `from` on: paused until `to` (null = until resumed; `to` = `from` resumes). Earlier days keep theirs. */
export function pausesFrom(p: ProcessItem, from: string, to: string | null): ProcessItem['pauses'] {
  const kept = (p.pauses ?? []).filter((x) => x.from < from)
  const last = kept.at(-1)
  // One that reaches `from` simply continues (or is cut there).
  if (last && (!last.to || last.to >= from)) kept[kept.length - 1] = { from: last.from, to }
  else if (to !== from) kept.push({ from, to })
  return kept
}

/** A process dropped on another day. Earlier days (today included) stay as they are: it's paused from
 *  tomorrow and comes back on `date`. Dropped on today it resumes. null = it can't go there. */
export function movedProcess(p: ProcessItem, date: string, now = today()): Partial<ProcessItem> | null {
  if (p.doneOn) return null
  if (containerDate(p.container)! > now) return date >= now ? { container: `day:${date}`, pauses: [] } : null // not started yet
  if (date > now) return { pauses: pausesFrom(p, nextDay(now), date) }
  return date === now && pauseAfter(p, now) ? { pauses: pausesFrom(p, now, now) } : null
}

/** Finished as of that day (it reached 100% on or before it). */
export const processDoneBy = (p: ProcessItem, date: string) => !!p.doneOn && p.doneOn <= date
