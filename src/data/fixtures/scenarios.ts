import { eachDateKey, mondayOf, monthKeyOf, addDaysToKey, toDateKey, type DateKey } from '@/lib/dates'
import { richText } from '@/lib/rich-text'
import type { Fixture, Item, NoteItem, ProcessItem, RoutineRule } from '../types'
import { buildFixtures } from './build-fixtures'
import { at, BUSY_DAY, dayItems, FILLER_DAY, OVERLAP_DAY, planItems, processItem, stintTasks, type DaySpec } from './day-content'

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

/** The default week with no live Stint. */
export const noStint: Scenario = (now) => buildFixtures(now, { stint: 'none' })

/** The default week with a running Stint that has no timecap. */
export const noTimecapStint: Scenario = (now) => buildFixtures(now, { stint: 'noTimecap' })

/** The default week with a Stint started 20 seconds ago, with no tasks. */
export const firstMinuteStint: Scenario = (now) => buildFixtures(now, { stint: 'firstMinute' })

/** The default week with a Stint whose 50 minutes ran out 2 minutes ago. */
export const timeUpStint: Scenario = (now) => buildFixtures(now, { stint: 'timeUp' })

/** The default week with a Stint that runs out 10 seconds from `now`. */
export const almostUpStint: Scenario = (now) => buildFixtures(now, { stint: 'almostUp' })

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

/** The last 31st before a day: a monthly routine started there clamps in shorter months. */
function last31stBefore(date: DateKey): DateKey {
  const days = eachDateKey(addDaysToKey(date, -62), addDaysToKey(date, -1)).filter((day) => day.endsWith('-31'))
  return days[days.length - 1]
}

/**
 * The default week plus one of each compact item's edge: a done task, a monthly routine started on a 31st
 * (`rule-bills`), a process finished yesterday, a blank reminder and a note with a project.
 */
export const compactItems: Scenario = (now) => {
  const base = buildFixtures(now)
  const today = toDateKey(now)
  const placement = { kind: 'day', date: today } as const
  const rangeStart = base.rules.find((rule) => rule.id === 'rule-stretch')?.startDate ?? today
  const bills: RoutineRule = {
    id: 'rule-bills',
    text: 'Send the invoices',
    repeat: 'monthly',
    projectId: 'proj-product',
    startDate: last31stBefore(rangeStart),
    endDate: null,
    startMin: at(11),
    skip: base.emptyDays,
    remind: false,
    anchorDate: null,
  }
  const yesterday = addDaysToKey(today, -1)
  const shipped: ProcessItem = processItem(
    { id: 'compact-process', text: 'Ship the changelog', progress: 100, start: yesterday, startMin: at(12), doneOn: yesterday },
    EXTRA_ORDER,
  )
  const extras: readonly Item[] = [
    { type: 'task', id: 'compact-task', order: EXTRA_ORDER + 1, projectId: 'proj-home', placement, text: 'Water the plants', done: true, startMin: at(12, 30) },
    { type: 'reminder', id: 'compact-reminder', order: EXTRA_ORDER + 2, projectId: null, placement, text: '', startMin: at(14, 30) },
    { type: 'note', id: 'compact-note', order: EXTRA_ORDER + 3, projectId: 'proj-writing', placement, title: 'Launch ideas', body: richText('Start with the calendar.'), startMin: at(15) },
  ]
  return {
    ...base,
    items: [...base.items, shipped, ...extras],
    rules: [...base.rules, bills],
    // Yesterday may be the fixture's empty day; with the finished process on it, it is not empty any more.
    emptyDays: base.emptyDays.filter((date) => date !== yesterday),
  }
}

/** Days before today, title and body of the older notes of `notesArchive`. */
const ARCHIVE_NOTES: readonly (readonly [id: string, daysAgo: number, title: string, body: readonly string[]])[] = [
  ['archive-standup', 4, 'Standup follow ups', ['Send the recap before lunch.']],
  ['archive-untitled', 9, '', ['Call the venue about the October dates and ask for a quiet room.']],
  ['archive-blank', 13, '', ['']],
  ['archive-long', 20, 'Long review', Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1}: what went well, what did not, and what to try next week.`)],
  ['archive-pricing', 27, 'Pricing thoughts', ['One plan is enough for now.']],
  ['archive-interview', 35, 'Interview takeaways', ['People plan on Sunday evening.']],
  ['archive-ideas', 44, 'A very long title that will not fit on one line of the list and is cut with an ellipsis', ['Short body.']],
  ['archive-retro', 50, 'October retro', ['Fewer meetings helped.']],
  ['archive-reading', 58, 'Reading', ['Finish the chapter on attention.']],
  ['archive-garden', 66, 'Garden', ['Plant the bulbs before the frost.']],
  ['archive-trip', 75, 'Trip plan', ['Book the early train.']],
  ['archive-budget', 85, 'Budget', ['Move the subscriptions to one card.']],
  ['archive-first', 95, 'First week', ['Start small.']],
]

/** The default week with notes reaching back three months, including blank and long ones and two more Plan notes. */
export const notesArchive: Scenario = (now) => {
  const base = buildFixtures(now)
  const today = toDateKey(now)
  const notes = ARCHIVE_NOTES.map(
    ([id, daysAgo, title, body], index): NoteItem => ({
      type: 'note',
      id,
      order: EXTRA_ORDER + index,
      projectId: null,
      placement: { kind: 'day', date: addDaysToKey(today, -daysAgo) },
      title,
      body: richText(...body),
      startMin: at(9),
    }),
  )
  const plans = [
    ...planItems('week', mondayOf(addDaysToKey(today, -28)), {
      goals: [],
      notes: [{ title: 'Focus for the week', body: ['Ship one thing.'] }],
      backlog: [],
    }),
    ...planItems('month', monthKeyOf(addDaysToKey(today, -60)), {
      goals: [],
      notes: [{ title: 'Month intentions', body: ['Sleep more.'] }],
      backlog: [],
    }),
  ]
  return { ...base, items: [...base.items, ...notes, ...plans] }
}
