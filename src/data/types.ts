import type { DateKey, Minutes } from '@/lib/dates'
import type { RichText } from '@/lib/rich-text'

export type { DateKey, Minutes, RichText }

/** The project color names, matching the `--color-project-*` tokens in `src/index.css`. */
export type ProjectColorKey = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'violet' | 'pink'

export type PlanScope = 'week' | 'month'
export type PlanSection = 'goals' | 'notes' | 'backlog'

/** On one day of the calendar. */
export interface DayPlacement {
  readonly kind: 'day'
  readonly date: DateKey
}

/** In the Plan panel: a week (key is its Monday 'yyyy-MM-dd') or a month (key is 'yyyy-MM'). */
export interface PlanPlacement<S extends PlanSection = PlanSection> {
  readonly kind: 'plan'
  readonly scope: PlanScope
  readonly key: string
  readonly section: S
}

/** Inside a Stint's own task list. */
export interface StintPlacement {
  readonly kind: 'stint'
  readonly stintId: string
}

/** Where an item lives. */
export type Placement = DayPlacement | PlanPlacement | StintPlacement

export type RepeatKind = 'daily' | 'weekly' | 'monthly'

interface BaseItem {
  readonly id: string
  readonly order: number
  readonly projectId: string | null
}

export interface EventItem extends BaseItem {
  readonly type: 'event'
  readonly placement: DayPlacement
  readonly title: string
  readonly startMin: Minutes
  readonly endMin: Minutes
  readonly link: string | null
  readonly notes: RichText | null
  /** Null means it does not repeat. Copies are derived when reading, never stored (spec 0010). */
  readonly repeat: RepeatKind | null
}

export type StintStatus = 'running' | 'paused' | 'finished'

export interface StintItem extends BaseItem {
  readonly type: 'stint'
  readonly placement: DayPlacement
  readonly title: string | null
  readonly startMin: Minutes
  /** Null while running or paused, set once finished. */
  readonly endMin: Minutes | null
  /**
   * Only means something once finished; a running or paused Stint stores 0 (the clock holds the live time).
   * A finished Stint with 0 is a planned or not yet logged block (made from the grid, spec 0009).
   */
  readonly focusedMin: number
  readonly status: StintStatus
  readonly notes: RichText | null
}

interface TaskFields extends BaseItem {
  readonly type: 'task'
  readonly text: string
  readonly done: boolean
}

/** A task on a day always has a time; a backlog task or a Stint's task has none. */
export type TaskItem = TaskFields &
  (
    | { readonly placement: DayPlacement; readonly startMin: Minutes }
    | { readonly placement: PlanPlacement<'backlog'> | StintPlacement; readonly startMin: null }
  )

interface NoteFields extends BaseItem {
  readonly type: 'note'
  readonly title: string
  readonly body: RichText
}

/** A note on a day always has a time; a Plan note has none. */
export type NoteItem = NoteFields &
  (
    | { readonly placement: DayPlacement; readonly startMin: Minutes }
    | { readonly placement: PlanPlacement<'notes'>; readonly startMin: null }
  )

export interface RoutineItem extends BaseItem {
  readonly type: 'routine'
  readonly placement: DayPlacement
  readonly text: string
  readonly done: boolean
  readonly repeat: RepeatKind
  readonly startMin: Minutes
  /** Ring at `startMin` (feature 31). */
  readonly remind: boolean
  readonly ruleId: string
  /** The date this copy was scheduled for; stays the same when the copy is moved to another day. */
  readonly ruleDate: DateKey
}

export interface PauseRange {
  readonly from: DateKey
  /** Exclusive end; null means paused until resumed. */
  readonly to: DateKey | null
}

export interface ProcessItem extends BaseItem {
  readonly type: 'process'
  /** The start day. */
  readonly placement: DayPlacement
  readonly text: string
  /** 0 to 100. */
  readonly progress: number
  /** Set exactly when progress is 100. */
  readonly doneOn: DateKey | null
  readonly pauses: readonly PauseRange[]
  readonly rank: number | null
  readonly startMin: Minutes
  /** Ring at `startMin` (feature 31). */
  readonly remind: boolean
}

export interface ReminderItem extends BaseItem {
  readonly type: 'reminder'
  readonly placement: DayPlacement
  readonly text: string
  readonly startMin: Minutes
}

export interface GoalItem extends BaseItem {
  readonly type: 'goal'
  readonly placement: PlanPlacement<'goals'>
  readonly text: string
  readonly done: boolean
}

/** Everything that can sit in the calendar or the Plan panel, told apart by `type`. */
export type Item =
  | EventItem
  | StintItem
  | TaskItem
  | NoteItem
  | RoutineItem
  | ProcessItem
  | ReminderItem
  | GoalItem

export type ItemType = Item['type']

export interface Project {
  readonly id: string
  readonly name: string
  readonly colorKey: ProjectColorKey
  /** A deleted project keeps its items; they show a grey `~deleted-<name>` dot. */
  readonly deleted: boolean
}

/** A repeating routine: one rule that generates a copy per scheduled date. */
export interface RoutineRule {
  readonly id: string
  readonly text: string
  readonly repeat: RepeatKind
  readonly projectId: string | null
  readonly startDate: DateKey
  /** Inclusive; null repeats forever. */
  readonly endDate: DateKey | null
  readonly startMin: Minutes
  readonly skip: readonly DateKey[]
  readonly remind: boolean
  /** The date that sets the weekday or day of the month; null means `startDate`. On or before `startDate`. */
  readonly anchorDate: DateKey | null
}

/** The live timer of the running or paused Stint (session state, so a tick never redraws the grid). */
export interface StintClock {
  readonly stintId: string
  /** Null means no timecap. */
  readonly plannedMin: number | null
  /** ISO instant. */
  readonly startedAt: string
  /** ISO instant the current pause began, null while running. */
  readonly pausedAt: string | null
  /** Total milliseconds paused before the current pause. */
  readonly pausedMs: number
  /** ISO instant the countdown reached zero, or null. */
  readonly timeUpAt: string | null
}

/** A complete set of mock data: what `buildFixtures` returns and `loadFixture` loads. */
export interface Fixture {
  readonly projects: readonly Project[]
  readonly items: readonly Item[]
  readonly rules: readonly RoutineRule[]
  readonly clock: StintClock | null
  /** Days that are meant to be empty (no items, no routine copies, no processes). */
  readonly emptyDays: readonly DateKey[]
}

/** The Stint that is running or paused, with its clock. */
export interface LiveStint {
  readonly item: StintItem
  readonly clock: StintClock
}

/** Names the item type to a label; adding an item type fails this switch's `never` check. */
export function itemTypeLabel(type: ItemType): string {
  switch (type) {
    case 'event':
      return 'Event'
    case 'stint':
      return 'Stint'
    case 'task':
      return 'Task'
    case 'note':
      return 'Note'
    case 'routine':
      return 'Routine'
    case 'process':
      return 'Process'
    case 'reminder':
      return 'Reminder'
    case 'goal':
      return 'Goal'
    default: {
      const unreachable: never = type
      return unreachable
    }
  }
}

/** Names where an item lives; adding a placement kind fails this switch's `never` check. */
export function placementLabel(placement: Placement): string {
  switch (placement.kind) {
    case 'day':
      return `day ${placement.date}`
    case 'plan':
      return `plan ${placement.scope} ${placement.key} ${placement.section}`
    case 'stint':
      return `stint ${placement.stintId}`
    default: {
      const unreachable: never = placement
      return unreachable
    }
  }
}

/** The signed in person. Phase 1 uses a fixture; feature 26 fills it from the account. */
export interface User {
  readonly name: string
  readonly email: string
}
