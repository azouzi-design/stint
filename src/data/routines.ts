import { dayOfMonth, daysInMonthOf, eachDateKey, weekdayOf, type DateKey } from '@/lib/dates'
import type { Item, RoutineItem, RoutineRule } from './types'

/** Order of a generated routine copy (ties between rules are broken by `ruleId` when sorting). */
export const ROUTINE_COPY_ORDER = 1000

/** The id of a routine copy: `<ruleId>:<ruleDate>`. */
export function routineCopyId(ruleId: string, ruleDate: DateKey): string {
  return `${ruleId}:${ruleDate}`
}

/** True when the rule puts a copy on this date (repeat, start, end and skip dates all considered). */
export function isRoutineScheduled(rule: RoutineRule, date: DateKey): boolean {
  if (date < rule.startDate) return false
  if (rule.endDate !== null && date > rule.endDate) return false
  if (rule.skip.includes(date)) return false
  switch (rule.repeat) {
    case 'daily':
      return true
    case 'weekly':
      return weekdayOf(date) === weekdayOf(rule.startDate)
    case 'monthly':
      // The 31st lands on the last day of shorter months.
      return dayOfMonth(date) === Math.min(dayOfMonth(rule.startDate), daysInMonthOf(date))
    default: {
      const unreachable: never = rule.repeat
      return unreachable
    }
  }
}

function generatedCopy(rule: RoutineRule, ruleDate: DateKey): RoutineItem {
  return {
    type: 'routine',
    id: routineCopyId(rule.id, ruleDate),
    order: ROUTINE_COPY_ORDER,
    projectId: rule.projectId,
    placement: { kind: 'day', date: ruleDate },
    text: rule.text,
    done: false,
    repeat: rule.repeat,
    startMin: rule.startMin,
    ruleId: rule.id,
    ruleDate,
  }
}

function isStoredCopyOf(item: Item, rule: RoutineRule): item is RoutineItem {
  return item.type === 'routine' && item.ruleId === rule.id
}

/**
 * The copies of one rule that show up between `from` and `to` (both included): a generated copy per
 * scheduled date, with a stored copy of the same `ruleId` and `ruleDate` taking its place. A stored
 * copy counts on its own placement date, so a moved copy shows on its new day.
 */
export function routineCopies(
  rule: RoutineRule,
  items: readonly Item[],
  from: DateKey,
  to: DateKey,
): readonly RoutineItem[] {
  const stored = items.filter((item): item is RoutineItem => isStoredCopyOf(item, rule)).filter(
    (copy) =>
      copy.ruleDate >= rule.startDate &&
      (rule.endDate === null || copy.ruleDate <= rule.endDate) &&
      !rule.skip.includes(copy.ruleDate),
  )
  const overridden: ReadonlySet<DateKey> = new Set(stored.map((copy) => copy.ruleDate))
  const generated = eachDateKey(from, to)
    .filter((date) => isRoutineScheduled(rule, date) && !overridden.has(date))
    .map((date) => generatedCopy(rule, date))
  const storedInRange = stored.filter((copy) => copy.placement.date >= from && copy.placement.date <= to)
  return [...generated, ...storedInRange]
}

/** Finds one routine copy by its `<ruleId>:<ruleDate>` id, stored or generated; undefined when the rule does not schedule it. */
export function findRoutineCopy(
  rules: readonly RoutineRule[],
  items: readonly Item[],
  id: string,
): RoutineItem | undefined {
  const rule = rules.find((candidate) => id.startsWith(`${candidate.id}:`))
  if (rule === undefined) return undefined
  const ruleDate = id.slice(rule.id.length + 1)
  const stored = items.find((item) => item.id === id)
  if (stored !== undefined && stored.type === 'routine') return stored
  return isRoutineScheduled(rule, ruleDate) ? generatedCopy(rule, ruleDate) : undefined
}
