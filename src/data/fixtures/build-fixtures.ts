import { addMonths, endOfMonth, startOfMonth, subMonths } from 'date-fns'
import {
  addDaysToKey,
  dayOfMonth,
  eachDateKey,
  minutesOfDay,
  mondayOf,
  monthKeyOf,
  toDateKey,
  weekdayOf,
  type DateKey,
  type Minutes,
} from '@/lib/dates'
import { routineCopyId } from '../routines'
import type { Fixture, Item, Project, RoutineItem, RoutineRule, StintClock, StintItem } from '../types'
import {
  at,
  BUSY_DAY,
  dayItems,
  everydaySpecs,
  OVERLAP_DAY,
  planItems,
  processItem,
  stintTasks,
  type ProcessSpec,
} from './day-content'

/** `almostUp` runs out 10 seconds after `now`; `timeUp` ran out 2 minutes before it. */
export type StintOption = 'running' | 'paused' | 'none' | 'noTimecap' | 'firstMinute' | 'timeUp' | 'almostUp'

export interface BuildOptions {
  /** Which live Stint the fixture holds today. Defaults to a running one. */
  readonly stint?: StintOption
}

/** How long the fixture's live Stint has been going, in real milliseconds. */
const STINT_ELAPSED_MS: Readonly<Record<Exclude<StintOption, 'none'>, number>> = {
  running: 25 * 60_000,
  paused: 25 * 60_000,
  noTimecap: 25 * 60_000,
  firstMinute: 20_000,
  timeUp: 52 * 60_000,
  almostUp: 49 * 60_000 + 50_000,
}
/** Time already spent paused in the paused variant. */
const STINT_PAUSED_MS = 3 * 60_000
const STINT_PLANNED_MIN = 50
export const RUNNING_STINT_ID = 'stint-running'

/** The five projects: five different colors, one deleted. */
export const PROJECTS: readonly Project[] = [
  { id: 'proj-product', name: 'Product', colorKey: 'blue', deleted: false },
  { id: 'proj-research', name: 'Research', colorKey: 'violet', deleted: false },
  { id: 'proj-writing', name: 'Writing', colorKey: 'orange', deleted: false },
  { id: 'proj-home', name: 'Home', colorKey: 'green', deleted: false },
  { id: 'proj-archive', name: 'Old pilot', colorKey: 'pink', deleted: true },
]

function finishedStint(
  id: string,
  date: DateKey,
  start: Minutes,
  end: Minutes,
  focusedMin: number,
  title: string | null,
  projectId: string | null,
  order: number,
): StintItem {
  return {
    type: 'stint',
    id,
    order,
    projectId,
    placement: { kind: 'day', date },
    title,
    startMin: start,
    endMin: end,
    focusedMin,
    status: 'finished',
    notes: null,
  }
}

/**
 * Builds the mock data every Phase 1 screen reads, relative to `now`: five projects, items from the
 * first day of last month to the last day of next month, routine rules, plan items, and one live
 * Stint. Pure: the same `now` and options always give the same result, ids included.
 */
export function buildFixtures(now: Date, options: BuildOptions = {}): Fixture {
  const stintOption = options.stint ?? 'running'
  const today = toDateKey(now)
  const rangeStart = toDateKey(startOfMonth(subMonths(now, 1)))
  const rangeEnd = toDateKey(endOfMonth(addMonths(now, 1)))
  const monday = mondayOf(today)
  const thisMonth = monthKeyOf(today)

  // The three hard days of this week, none of them today (today holds the live Stint).
  const others = eachDateKey(monday, addDaysToKey(monday, 6)).filter((date) => date !== today)
  const emptyDay = others[1]
  const overlapDay = others[3]
  const busyDay = others[4]

  // One more day with plenty of items in this month, for the month view's `+N items`.
  const monthDays = eachDateKey(`${thisMonth}-01`, rangeMonthEnd(thisMonth))
  const hardDays: ReadonlySet<DateKey> = new Set([today, emptyDay, overlapDay])
  const monthBusyDay =
    monthKeyOf(busyDay) === thisMonth ? busyDay : (monthDays.slice(14).find((date) => !hardDays.has(date)) ?? busyDay)
  const specialDays: ReadonlySet<DateKey> = new Set([emptyDay, overlapDay, busyDay, monthBusyDay])

  /** The closest day at or before today plus `offset` that is not today and not one of the hard days. */
  const freeDay = (offset: number): DateKey =>
    Array.from({ length: 8 }, (_, step) => addDaysToKey(today, offset - step)).find(
      (date) => date !== today && !specialDays.has(date),
    ) ?? addDaysToKey(today, offset - 8)

  const everyday = eachDateKey(rangeStart, rangeEnd)
    .filter((date) => !specialDays.has(date))
    .flatMap((date) => dayItems(date, everydaySpecs(weekdayOf(date), dayOfMonth(date))))

  const hardDayItems = [
    ...dayItems(busyDay, BUSY_DAY, 'busy', 1000),
    ...(monthBusyDay === busyDay ? [] : dayItems(monthBusyDay, BUSY_DAY, 'busy', 1000)),
    ...dayItems(overlapDay, OVERLAP_DAY, 'overlap', 1000),
  ]

  // Routines: every rule skips the empty day, so that day has nothing at all.
  const firstFriday = eachDateKey(rangeStart, addDaysToKey(rangeStart, 6)).find((d) => weekdayOf(d) === 5) ?? rangeStart
  const rules: readonly RoutineRule[] = [
    {
      id: 'rule-stretch',
      text: 'Morning stretch',
      repeat: 'daily',
      projectId: 'proj-home',
      startDate: rangeStart,
      endDate: null,
      startMin: at(7, 30),
      skip: [emptyDay],
      remind: false,
      anchorDate: null,
    },
    {
      id: 'rule-weekly-review',
      text: 'Weekly review',
      repeat: 'weekly',
      projectId: 'proj-product',
      startDate: firstFriday,
      endDate: null,
      startMin: at(16, 30),
      skip: [emptyDay],
      remind: true,
      anchorDate: null,
    },
    {
      id: 'rule-rent',
      text: 'Pay the rent',
      repeat: 'monthly',
      projectId: null,
      startDate: addDaysToKey(rangeStart, 4),
      endDate: null,
      startMin: at(8, 15),
      skip: [emptyDay],
      remind: false,
      anchorDate: null,
    },
    {
      id: 'rule-practice',
      text: 'Language practice',
      repeat: 'weekly',
      projectId: 'proj-research',
      startDate: addDaysToKey(rangeStart, 2),
      endDate: addDaysToKey(monday, -1),
      startMin: at(19),
      skip: [emptyDay],
      remind: false,
      anchorDate: null,
    },
  ]
  const stretchDay = freeDay(-1)
  const stretchDone: RoutineItem = {
    type: 'routine',
    id: routineCopyId('rule-stretch', stretchDay),
    order: 1000,
    projectId: 'proj-home',
    placement: { kind: 'day', date: stretchDay },
    text: 'Morning stretch',
    done: true,
    repeat: 'daily',
    startMin: at(7, 30),
    remind: false,
    ruleId: 'rule-stretch',
    ruleDate: stretchDay,
  }

  // Stints: finished ones in the past (one with tasks), the live one today.
  const tasksDay = freeDay(-1)
  const finished: readonly Item[] = [
    finishedStint('stint-done-tasks', tasksDay, at(9), at(9, 50), 47, 'Write the research brief', 'proj-research', 500),
    finishedStint('stint-done-2', freeDay(-3), at(14), at(14, 25), 24, null, null, 500),
    finishedStint('stint-done-3', freeDay(-8), at(10), at(11), 55, 'Outline the launch post', 'proj-writing', 500),
    finishedStint(
      'stint-done-4',
      addDaysToKey(rangeStart, 10),
      at(15),
      at(15, 45),
      40,
      'Sort the research backlog',
      'proj-research',
      500,
    ),
    ...stintTasks(
      'stint-done-tasks',
      [
        { text: 'Collect the interview quotes', done: true },
        { text: 'Group them by theme', done: true },
        { text: 'Write the summary', done: true },
      ],
      'proj-research',
    ),
  ]

  const paused = stintOption === 'paused'
  const startedAt = new Date(now.getTime() - (stintOption === 'none' ? 0 : STINT_ELAPSED_MS[stintOption]))
  const live: readonly Item[] =
    stintOption === 'none'
      ? []
      : [
          {
            type: 'stint',
            id: RUNNING_STINT_ID,
            order: 500,
            projectId: 'proj-product',
            placement: { kind: 'day', date: today },
            title: 'Draft the onboarding copy',
            startMin: toDateKey(startedAt) === today ? minutesOfDay(startedAt) : 0,
            endMin: null,
            focusedMin: 0,
            status: paused ? 'paused' : 'running',
            notes: null,
          },
          // A Stint in its first minute holds nothing, so stopping it discards it.
          ...(stintOption === 'firstMinute'
            ? []
            : stintTasks(
                RUNNING_STINT_ID,
                [
                  { text: 'Outline the three screens', done: true },
                  { text: 'Write the empty state text', done: false },
                  { text: 'Check the tone with a teammate', done: false },
                ],
                'proj-product',
              )),
        ]
  const clock: StintClock | null =
    stintOption === 'none'
      ? null
      : {
          stintId: RUNNING_STINT_ID,
          plannedMin: stintOption === 'noTimecap' ? null : STINT_PLANNED_MIN,
          startedAt: startedAt.toISOString(),
          pausedAt: paused ? now.toISOString() : null,
          pausedMs: paused ? STINT_PAUSED_MS : 0,
          timeUpAt: null,
        }

  // Processes start after the empty day when it is in the past, so they never show on it.
  const afterEmpty = (date: DateKey): DateKey => (emptyDay < today && date <= emptyDay ? addDaysToKey(emptyDay, 1) : date)
  const laterOf = (a: DateKey, b: DateKey): DateKey => (a > b ? a : b)
  const processSpecs = ((): readonly ProcessSpec[] => {
    const learn = afterEmpty(addDaysToKey(today, -5))
    const read = afterEmpty(addDaysToKey(today, -4))
    const office = afterEmpty(addDaysToKey(today, -6))
    const trip = afterEmpty(addDaysToKey(today, -7))
    return [
      { id: 'proc-learn', text: 'Learn the new design tool', progress: 40, start: learn, startMin: at(9), rank: 1, project: 'proj-product', remind: true },
      {
        id: 'proc-read',
        text: 'Read the research backlog',
        progress: 20,
        start: read,
        startMin: at(10, 30),
        pauses: [{ from: addDaysToKey(read, 1), to: addDaysToKey(read, 2) }],
        project: 'proj-research',
      },
      {
        id: 'proc-office',
        text: 'Set up the home office',
        progress: 100,
        start: office,
        startMin: at(13),
        doneOn: laterOf(office, afterEmpty(addDaysToKey(today, -3))),
        rank: 2,
        project: 'proj-home',
      },
      {
        id: 'proc-trip',
        text: 'Plan the summer trip',
        progress: 60,
        start: trip,
        startMin: at(17),
        pauses: [{ from: laterOf(addDaysToKey(trip, 1), addDaysToKey(today, -2)), to: null }],
      },
    ]
  })()
  const processes = processSpecs.map((spec, index) => processItem(spec, (index + 1) * 100))

  const plan: readonly Item[] = [
    ...planItems('week', monday, {
      goals: [
        { text: 'Ship the onboarding flow', project: 'proj-product' },
        { text: 'Interview three customers', done: true, project: 'proj-research' },
        { text: 'Publish the launch post', project: 'proj-writing' },
      ],
      notes: [
        {
          title: 'Week notes',
          body: ['Keep mornings for deep work.', 'Meetings after lunch only.'],
        },
      ],
      backlog: [
        { text: 'Compare two pricing pages', project: 'proj-research' },
        { text: 'Fix the broken footer link', project: 'proj-product' },
        { text: 'Order a new desk lamp', project: 'proj-home' },
        { text: 'Rename the shared folders' },
      ],
    }),
    ...planItems('month', thisMonth, {
      goals: [
        { text: 'Launch the public beta', project: 'proj-product' },
        { text: 'Write four posts', project: 'proj-writing' },
        { text: 'Close out the old pilot', project: 'proj-archive' },
      ],
      notes: [
        { title: 'Month theme', body: ['Fewer things, finished.'], project: 'proj-product' },
        { title: 'Reading list', body: ['Three books on planning.', 'One on focus.'] },
      ],
      backlog: [
        { text: 'Plan the team offsite', project: 'proj-home' },
        { text: 'Review the analytics setup', project: 'proj-product' },
        { text: 'Back up the photo library' },
      ],
    }),
  ]

  return {
    projects: PROJECTS,
    items: [...everyday, ...hardDayItems, stretchDone, ...finished, ...live, ...processes, ...plan],
    rules,
    clock,
    emptyDays: [emptyDay],
  }
}

function rangeMonthEnd(month: string): DateKey {
  return toDateKey(endOfMonth(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1)))
}
