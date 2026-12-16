import { eachDateKey, mondayOf, monthKeyOf, addDaysToKey, toDateKey, type DateKey } from '@/lib/dates'
import type { Fixture, Item } from '../types'
import { buildFixtures } from './build-fixtures'
import { at, BUSY_DAY, dayItems, FILLER_DAY, OVERLAP_DAY, stintTasks, type DaySpec } from './day-content'

/** A named set of mock data for a story; stories pass a fixed date so they render the same every time. */
export type Scenario = (now: Date) => Fixture

/** The repeating meeting of the busy week: Monday of the week of `now`. */
const WEEKLY_EVENT: DaySpec = {
  type: 'event',
  title: 'Everyaisle weekly',
  start: at(10),
  end: at(11),
  project: 'proj-product',
  link: 'https://example.com/call/everyaisle',
  notes: ['Walk through the open questions.', 'Agree the next step before we end.'],
  repeat: 'weekly',
}

// Orders for scenario extras start high so they never collide with the base items of a day.
const EXTRA_ORDER = 100_000

/** A week with nothing in it: no items, routine copies, processes or Stints on any day of the week of `now`. */
export const emptyWeek: Scenario = (now) => {
  const base = buildFixtures(now, { stint: 'none' })
  const week = eachDateKey(mondayOf(toDateKey(now)), addDaysToKey(mondayOf(toDateKey(now)), 6))
  const inWeek = (date: DateKey) => week.includes(date)
  const items = base.items.filter(
    (item) =>
      item.type !== 'process' &&
      !(item.placement.kind === 'day' && inWeek(item.placement.date)) &&
      !(item.type === 'routine' && inWeek(item.ruleDate)),
  )
  const stintIds = new Set(items.filter((item) => item.type === 'stint').map((item) => item.id))
  return {
    ...base,
    items: items.filter((item) => item.placement.kind !== 'stint' || stintIds.has(item.placement.stintId)),
    rules: base.rules.map((rule) => ({ ...rule, skip: [...rule.skip.filter((date) => !inWeek(date)), ...week] })),
    emptyDays: week,
  }
}

/** Today is a crowded day: nine extra items on top of the usual ones. */
export const busyDay: Scenario = (now) => {
  const base = buildFixtures(now, { stint: 'none' })
  const weekly = dayItems(mondayOf(toDateKey(now)), [WEEKLY_EVENT], 'scenario-weekly', EXTRA_ORDER)
  return {
    ...base,
    items: [...base.items, ...dayItems(toDateKey(now), BUSY_DAY, 'scenario-busy', EXTRA_ORDER), ...weekly],
    // Monday may be the fixture's empty day; with the weekly event on it, it is not empty any more.
    emptyDays: base.emptyDays.filter((date) => date !== mondayOf(toDateKey(now))),
  }
}

/** Today has four blocks that overlap, and an event and a reminder that start at the same minute. */
export const overlapDay: Scenario = (now) => {
  const base = buildFixtures(now, { stint: 'none' })
  return { ...base, items: [...base.items, ...dayItems(toDateKey(now), OVERLAP_DAY, 'scenario-overlap', EXTRA_ORDER)] }
}

/** Every day of the month of `now` has several items, so the month view is packed. */
export const fullMonth: Scenario = (now) => {
  const base = buildFixtures(now)
  const month = monthKeyOf(toDateKey(now))
  const days = eachDateKey(`${month}-01`, addDaysToKey(`${month}-01`, 30)).filter((date) => monthKeyOf(date) === month)
  const extras: readonly Item[] = days.flatMap((date) => dayItems(date, FILLER_DAY, 'scenario-full', EXTRA_ORDER))
  return { ...base, items: [...base.items, ...extras], emptyDays: base.emptyDays.filter((date) => !days.includes(date)) }
}

/** The default week with a running Stint. */
export const runningStint: Scenario = (now) => buildFixtures(now, { stint: 'running' })

/** The default week with the same Stint paused. */
export const pausedStint: Scenario = (now) => buildFixtures(now, { stint: 'paused' })

const MORE_TASKS = [
  'Pull the themes into a table',
  'Pick three quotes for the summary',
  'Draft the open questions',
  'Check the numbers against the notes',
  'Add the screenshots',
  'Ask a teammate to read it',
  'Fold in the comments',
  'Write the next steps',
  'Share the brief with the team',
] as const

/** The default week with one finished Stint holding twelve tasks and another left on the deleted project. */
export const stintDetails: Scenario = (now) => {
  const base = buildFixtures(now)
  // Numbered after the three tasks the Stint already holds, so ids and orders stay unique.
  const extra = stintTasks(
    'stint-done-tasks',
    MORE_TASKS.map((text, index) => ({ text, done: index % 3 === 0 })),
    'proj-research',
  ).map((task, index): Item => ({ ...task, id: `stint-done-tasks-task-${index + 4}`, order: (index + 4) * 1000 }))
  return {
    ...base,
    items: [
      ...base.items.map((item) => (item.id === 'stint-done-3' ? { ...item, projectId: 'proj-archive' } : item)),
      ...extra,
    ],
  }
}

/** Nothing belongs to a project: no projects exist and every item and rule is unassigned. */
export const noProjects: Scenario = (now) => {
  const base = buildFixtures(now)
  return {
    ...base,
    projects: [],
    items: base.items.map((item) => ({ ...item, projectId: null })),
    rules: base.rules.map((rule) => ({ ...rule, projectId: null })),
  }
}
