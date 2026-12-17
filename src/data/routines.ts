import { addDaysToKey, eachDateKey, type DateKey } from '@/lib/dates'
import { isRepeatDay } from './repeat'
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
  return isRepeatDay(rule.repeat, rule.anchorDate ?? rule.startDate, date)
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
    remind: rule.remind,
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

/** The fields a routine edit may change. */
export type RoutinePatch = Partial<Pick<RoutineRule, 'text' | 'repeat' | 'remind'>>

/** The rules and items a routine write replaces; the same arrays when nothing changes. */
export interface RoutineData {
  readonly rules: readonly RoutineRule[]
  readonly items: readonly Item[]
}

/** Stores a copy with a new done mark: the stored one is replaced, a generated one is added. */
export function storeRoutineCopy(
  items: readonly Item[],
  copy: RoutineItem,
  patch: Pick<RoutineItem, 'done'>,
): readonly Item[] {
  const stored = items.find((item) => item.id === copy.id)
  if (stored === undefined) return [...items, { ...copy, ...patch }]
  if (stored.type !== 'routine' || stored.done === patch.done) return items
  return items.map((item) => (item === stored ? { ...stored, ...patch } : item))
}

/** The rules with one rule swapped for its replacements. */
function replaceRule(
  rules: readonly RoutineRule[],
  rule: RoutineRule,
  ...next: readonly RoutineRule[]
): readonly RoutineRule[] {
  return rules.flatMap((candidate) => (candidate === rule ? next : [candidate]))
}

/**
 * Applies an edit to the opened copy and every later one. From the rule's first copy the rule changes in place; from a
 * later one it splits: the earlier part takes the id `<ruleId>~<startDate>` and ends the day before, the later part
 * keeps the id, so the opened copy keeps its own. A repeat change restarts from the copy's date.
 */
export function splitRoutineRule(
  rules: readonly RoutineRule[],
  items: readonly Item[],
  copy: RoutineItem,
  patch: RoutinePatch,
): RoutineData {
  const rule = rules.find((candidate) => candidate.id === copy.ruleId)
  if (rule === undefined) return { rules, items }
  const { text = rule.text, repeat = rule.repeat, remind = rule.remind } = patch
  if (text === rule.text && repeat === rule.repeat && remind === rule.remind) return { rules, items }

  const restarts = repeat !== rule.repeat
  const from = copy.ruleDate
  const inPlace = from === rule.startDate
  const later: RoutineRule = {
    ...rule,
    text,
    repeat,
    remind,
    startDate: from,
    skip: inPlace ? rule.skip : rule.skip.filter((date) => date >= from),
    anchorDate: restarts ? null : inPlace ? rule.anchorDate : (rule.anchorDate ?? rule.startDate),
  }
  const earlier: RoutineRule = {
    ...rule,
    id: `${rule.id}~${rule.startDate}`,
    endDate: addDaysToKey(from, -1),
    skip: rule.skip.filter((date) => date < from),
  }

  const nextItems = items.flatMap((item): readonly Item[] => {
    if (!isStoredCopyOf(item, rule)) return [item]
    if (item.ruleDate < from) {
      if (inPlace) return [item]
      return [{ ...item, ruleId: earlier.id, id: routineCopyId(earlier.id, item.ruleDate) }]
    }
    return isRoutineScheduled(later, item.ruleDate) ? [{ ...item, text, repeat, remind }] : []
  })

  return { rules: inPlace ? replaceRule(rules, rule, later) : replaceRule(rules, rule, earlier, later), items: nextItems }
}

/** Ends the routine on the copy's date: this and earlier copies stay, later ones are gone. */
export function stopRoutineAfter(rules: readonly RoutineRule[], items: readonly Item[], copy: RoutineItem): RoutineData {
  const rule = rules.find((candidate) => candidate.id === copy.ruleId)
  if (rule === undefined || rule.endDate === copy.ruleDate) return { rules, items }
  return {
    rules: replaceRule(rules, rule, { ...rule, endDate: copy.ruleDate }),
    items: items.filter((item) => !(isStoredCopyOf(item, rule) && item.ruleDate > copy.ruleDate)),
  }
}

/** Removes one day of a routine: the date is skipped from now on and its stored copy goes. */
export function removeRoutineDay(rules: readonly RoutineRule[], items: readonly Item[], copy: RoutineItem): RoutineData {
  const rule = rules.find((candidate) => candidate.id === copy.ruleId)
  if (rule === undefined || rule.skip.includes(copy.ruleDate)) return { rules, items }
  return {
    rules: replaceRule(rules, rule, { ...rule, skip: [...rule.skip, copy.ruleDate] }),
    items: items.filter((item) => !(isStoredCopyOf(item, rule) && item.ruleDate === copy.ruleDate)),
  }
}

/**
 * Stores a copy at a new day and time with its own `ruleId` and `ruleDate`, so the rule never generates a second one.
 * A date that was skipped (a cut copy being pasted) is un-skipped.
 */
export function moveRoutineCopy(
  rules: readonly RoutineRule[],
  items: readonly Item[],
  copy: RoutineItem,
  target: { readonly date: DateKey; readonly startMin: number },
): RoutineData {
  const moved: RoutineItem = { ...copy, placement: { kind: 'day', date: target.date }, startMin: target.startMin }
  const rule = rules.find((candidate) => candidate.id === copy.ruleId)
  const nextRules =
    rule === undefined || !rule.skip.includes(copy.ruleDate)
      ? rules
      : replaceRule(rules, rule, { ...rule, skip: rule.skip.filter((date) => date !== copy.ruleDate) })
  const stored = items.some((item) => item.id === copy.id)
  return {
    rules: nextRules,
    items: stored ? items.map((item) => (item.id === copy.id ? moved : item)) : [...items, moved],
  }
}
