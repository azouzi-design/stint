import type { DateKey, Minutes } from '@/lib/dates'
import { richText } from '@/lib/rich-text'
import type { Item, PlanPlacement, PlanScope, ProcessItem, RepeatKind, StintPlacement } from '../types'

/** Hours and minutes as minutes since midnight: `at(9, 30)` is 570. */
export function at(hours: number, minutes = 0): Minutes {
  return hours * 60 + minutes
}

export type DaySpec =
  | {
      readonly type: 'event'
      readonly title: string
      readonly start: Minutes
      readonly end: Minutes
      readonly project?: string
      readonly link?: string
      readonly notes?: readonly string[]
      readonly repeat?: RepeatKind
    }
  | {
      readonly type: 'stint'
      readonly title: string
      readonly start: Minutes
      readonly end: Minutes
      readonly focused: number
      readonly project?: string
    }
  | {
      readonly type: 'task'
      readonly text: string
      readonly start: Minutes
      readonly done?: boolean
      readonly project?: string
    }
  | {
      readonly type: 'note'
      readonly title: string
      readonly body: readonly string[]
      readonly start: Minutes
      readonly project?: string
    }
  | { readonly type: 'reminder'; readonly text: string; readonly start: Minutes; readonly project?: string }

/**
 * Turns day specs into items for one date. Ids come from the date and the position, orders step by
 * 1000 from `orderStart`, so the same specs always give the same items.
 */
export function dayItems(
  date: DateKey,
  specs: readonly DaySpec[],
  idPrefix = 'day',
  orderStart = 2000,
): readonly Item[] {
  return specs.map((spec, index): Item => {
    const base = {
      id: `${idPrefix}-${spec.type}-${date}-${index + 1}`,
      order: orderStart + index * 1000,
      projectId: spec.project ?? null,
      placement: { kind: 'day', date } as const,
    }
    switch (spec.type) {
      case 'event':
        return {
          ...base,
          type: 'event',
          title: spec.title,
          startMin: spec.start,
          endMin: spec.end,
          link: spec.link ?? null,
          notes: spec.notes === undefined ? null : richText(...spec.notes),
          repeat: spec.repeat ?? null,
        }
      case 'stint':
        return {
          ...base,
          type: 'stint',
          title: spec.title,
          startMin: spec.start,
          endMin: spec.end,
          focusedMin: spec.focused,
          status: 'finished',
          notes: null,
        }
      case 'task':
        return { ...base, type: 'task', text: spec.text, done: spec.done ?? false, startMin: spec.start }
      case 'note':
        return { ...base, type: 'note', title: spec.title, body: richText(...spec.body), startMin: spec.start }
      case 'reminder':
        return { ...base, type: 'reminder', text: spec.text, startMin: spec.start }
      default: {
        const unreachable: never = spec
        return unreachable
      }
    }
  })
}

/** A day with nine items, enough to show `+N items` in the month view. */
export const BUSY_DAY: readonly DaySpec[] = [
  { type: 'event', title: 'Kickoff call', start: at(8, 30), end: at(9), project: 'proj-product' },
  { type: 'event', title: 'Focus: roadmap', start: at(9, 30), end: at(11), project: 'proj-product' },
  { type: 'event', title: 'Lunch break', start: at(12, 30), end: at(13, 15) },
  {
    type: 'event',
    title: 'Customer call',
    start: at(14),
    end: at(14, 45),
    project: 'proj-research',
    link: 'https://example.com/call/customer',
  },
  { type: 'task', text: 'Send the recap', start: at(15), project: 'proj-product' },
  { type: 'task', text: 'Book the venue', start: at(11, 30), project: 'proj-home' },
  { type: 'reminder', text: 'Pick up the parcel', start: at(17, 30), project: 'proj-home' },
  {
    type: 'note',
    title: 'Retro notes',
    body: ['What went well: the handoff was calm.', 'To try next time: a shorter agenda.'],
    start: at(18),
    project: 'proj-product',
  },
  { type: 'task', text: 'Refill the printer paper', start: at(15, 10) },
]

/** A day where four blocks overlap, and an event and a reminder start at the same minute. */
export const OVERLAP_DAY: readonly DaySpec[] = [
  { type: 'event', title: 'Workshop', start: at(9), end: at(11), project: 'proj-product' },
  { type: 'event', title: 'Interview', start: at(10), end: at(12), project: 'proj-research' },
  { type: 'event', title: 'Design review', start: at(9, 30), end: at(10, 30), project: 'proj-product' },
  { type: 'stint', title: 'Deep work', start: at(10, 30), end: at(11, 30), focused: 52, project: 'proj-writing' },
  { type: 'event', title: 'Planning', start: at(14), end: at(15), project: 'proj-product' },
  { type: 'reminder', text: 'Send the agenda', start: at(14), project: 'proj-product' },
  { type: 'task', text: 'Share the notes afterwards', start: at(15, 30) },
]

/** Five light items for a day that should look full next to the others. */
export const FILLER_DAY: readonly DaySpec[] = [
  { type: 'event', title: 'Quick sync', start: at(11), end: at(11, 30), project: 'proj-product' },
  { type: 'task', text: 'Clear the inbox', start: at(13, 30) },
  { type: 'task', text: 'Read one article', start: at(15), project: 'proj-writing' },
  { type: 'reminder', text: 'Stretch break', start: at(16) },
  { type: 'task', text: 'Plan tomorrow', start: at(17, 30), project: 'proj-product' },
]

/** The everyday items for one date, chosen by weekday and day of the month so the calendar varies. */
export function everydaySpecs(weekday: number, dayOfMonth: number): readonly DaySpec[] {
  const byWeekday = ((): readonly DaySpec[] => {
    switch (weekday) {
      case 1:
        return [
          { type: 'event', title: 'Planning check in', start: at(10), end: at(10, 45), project: 'proj-product' },
          { type: 'task', text: 'Review the week plan', start: at(9), project: 'proj-product' },
        ]
      case 2:
        return [
          {
            type: 'event',
            title: 'Customer interview',
            start: at(11),
            end: at(12),
            project: 'proj-research',
            link: 'https://example.com/room/interview',
            notes: ['Ask about the first week.', 'Listen for what they skip.'],
          },
          { type: 'task', text: 'Write up the interview notes', start: at(14), project: 'proj-research' },
        ]
      case 3:
        return [
          { type: 'event', title: 'Draft the launch post', start: at(9), end: at(11), project: 'proj-writing' },
          { type: 'reminder', text: 'Send the invoice', start: at(16) },
        ]
      case 4:
        return [
          { type: 'event', title: 'Design review', start: at(14), end: at(15, 30), project: 'proj-product' },
          { type: 'task', text: 'Answer the open comments', start: at(11), project: 'proj-product' },
        ]
      case 5:
        return [
          { type: 'event', title: 'Team lunch', start: at(12, 30), end: at(13, 30) },
          { type: 'task', text: 'Tidy the inbox', start: at(16) },
        ]
      case 6:
        return [
          { type: 'task', text: 'Water the plants', start: at(9, 30), project: 'proj-home' },
          { type: 'reminder', text: 'Call a friend', start: at(11), project: 'proj-home' },
        ]
      default:
        return [{ type: 'task', text: 'Plan next week', start: at(18) }]
    }
  })()
  const extras: readonly DaySpec[] = [
    ...(dayOfMonth % 7 === 3
      ? ([
          {
            type: 'note',
            title: 'An idea worth keeping',
            body: ['Show the week before the month.', 'People plan in weeks, then zoom out.'],
            start: at(15),
            project: 'proj-writing',
          },
        ] as const)
      : []),
    ...(dayOfMonth === 10
      ? ([{ type: 'task', text: 'Wrap up the old pilot', start: at(13), project: 'proj-archive' }] as const)
      : []),
  ]
  return [...byWeekday, ...extras]
}

export interface PlanSpec {
  readonly goals: readonly { readonly text: string; readonly done?: boolean; readonly project?: string }[]
  readonly notes: readonly { readonly title: string; readonly body: readonly string[]; readonly project?: string }[]
  readonly backlog: readonly { readonly text: string; readonly project?: string }[]
}

/** The goals, notes and backlog of one week or month. */
export function planItems(scope: PlanScope, key: string, spec: PlanSpec): readonly Item[] {
  const place = <S extends 'goals' | 'notes' | 'backlog'>(section: S): PlanPlacement<S> => ({
    kind: 'plan',
    scope,
    key,
    section,
  })
  const id = (section: string, index: number) => `plan-${scope}-${key}-${section}-${index + 1}`
  return [
    ...spec.goals.map(
      (goal, index): Item => ({
        type: 'goal',
        id: id('goals', index),
        order: (index + 1) * 1000,
        projectId: goal.project ?? null,
        placement: place('goals'),
        text: goal.text,
        done: goal.done ?? false,
      }),
    ),
    ...spec.notes.map(
      (note, index): Item => ({
        type: 'note',
        id: id('notes', index),
        order: (index + 1) * 1000,
        projectId: note.project ?? null,
        placement: place('notes'),
        title: note.title,
        body: richText(...note.body),
        startMin: null,
      }),
    ),
    ...spec.backlog.map(
      (task, index): Item => ({
        type: 'task',
        id: id('backlog', index),
        order: (index + 1) * 1000,
        projectId: task.project ?? null,
        placement: place('backlog'),
        text: task.text,
        done: false,
        startMin: null,
      }),
    ),
  ]
}

/** Tasks that live inside one Stint. */
export function stintTasks(
  stintId: string,
  tasks: readonly { readonly text: string; readonly done: boolean }[],
  projectId: string | null,
): readonly Item[] {
  const placement: StintPlacement = { kind: 'stint', stintId }
  return tasks.map(
    (task, index): Item => ({
      type: 'task',
      id: `${stintId}-task-${index + 1}`,
      order: (index + 1) * 1000,
      projectId,
      placement,
      text: task.text,
      done: task.done,
      startMin: null,
    }),
  )
}

export interface ProcessSpec {
  readonly id: string
  readonly text: string
  readonly progress: number
  readonly start: DateKey
  /** The time of day the process shows at. */
  readonly startMin: Minutes
  readonly doneOn?: DateKey
  readonly pauses?: ProcessItem['pauses']
  readonly rank?: number
  readonly project?: string
  readonly remind?: boolean
}

/** A process item that starts on one day. */
export function processItem(spec: ProcessSpec, order: number): ProcessItem {
  return {
    type: 'process',
    id: spec.id,
    order,
    projectId: spec.project ?? null,
    placement: { kind: 'day', date: spec.start },
    text: spec.text,
    progress: spec.progress,
    doneOn: spec.doneOn ?? null,
    pauses: spec.pauses ?? [],
    rank: spec.rank ?? null,
    startMin: spec.startMin,
    remind: spec.remind ?? false,
  }
}
