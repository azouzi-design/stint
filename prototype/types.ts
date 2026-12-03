// ─── Containers ────────────────────────────────────────────────────────
// Every item lives in exactly one container, identified by a string key:
//   day:2026-11-12
//   week:2026-11-09:goals      (week key = that week's Monday)
//   month:2026-11:backlog
//   session:<id>              (tasks inside a focus session, shown in its popup)
export type Section = 'goals' | 'notes' | 'backlog'
export type ContainerKey = string

// ─── Items ─────────────────────────────────────────────────────────────
interface BaseItem {
  id: string
  container: ContainerKey
  order: number
  /** The row it sits in, in a day or weekly / monthly list (see lib/slots). Missing = first free row. */
  slot?: number
  projectId: string | null
}

export interface TaskItem extends BaseItem {
  type: 'task'
  text: string
  done: boolean
}

export interface NoteItem extends BaseItem {
  type: 'note'
  text: string
}

export interface EventItem extends BaseItem {
  type: 'event'
  title: string
  start: string // 'HH:mm'
  end: string // 'HH:mm'
  link: string | null
  /** Free text, written in the event's popup. */
  notes?: string
}

export interface SessionItem extends BaseItem {
  type: 'session'
  status: 'active' | 'finished'
  /** Optional name ("Pitch deck"), set when starting or in the popup. Missing = unnamed. */
  title?: string
  startedAt: string // ISO
  endedAt: string | null // ISO, set once finished
  /** Focused minutes (pauses excluded). Missing on older data = end − start. */
  focusedMin?: number
  /** It was made from this task (which it replaced): brought back if the Stint is discarded. */
  fromTask?: { text: string; done: boolean }
  /** Tentative: tasks checked off while this session was running. */
  taskIds?: string[]
  /** Free text, written in the session's popup. Its own tasks are items in `session:<id>`. */
  notes?: string
}

/** The running focus session (one at a time). Everything is derived from timestamps. */
export interface ActiveSession {
  itemId: string
  /** null = no timecap: the session counts up and never reaches time's up. */
  plannedMin: number | null
  startedAt: string // ISO
  pausedAt: string | null // ISO while paused
  pausedMs: number // total paused time so far
  /** Set when the countdown reaches zero; the session then waits for the user. */
  timeUpAt: string | null
}

/** Where this browser's copy of "My calendar" stands with the database (see lib/sync.ts).
 *  Saved with the calendar, so the two always agree. */
export interface SyncMeta {
  /** Whose calendar this browser holds. */
  userId: string
  /** Latest `updated_at` seen: the next catch-up asks only for rows changed after it (null = reload everything). */
  cursor: string | null
  /** When this browser last caught up (ms). Long ago = reload everything. */
  checkedAt: number
  /** Changes not saved to the database yet (ids per table; the running session), retried after a reload. */
  dirty: { projects: string[]; routine_rules: string[]; items: string[]; active: boolean }
}

export type Repeat = 'daily' | 'weekly' | 'monthly'

export interface RoutineItem extends BaseItem {
  type: 'routine'
  text: string
  done: boolean
  repeat: Repeat
  /** The rule this copy was generated from, and the date it was scheduled for.
   *  The scheduled date stays the same if the copy is dragged to another day. */
  ruleId?: string
  ruleDate?: string // 'yyyy-MM-dd'
}

/** A repeating routine. Copies are generated per day/week/month until `end`. */
export interface RoutineRule {
  id: string
  text: string
  repeat: Repeat
  projectId: string | null
  start: string // 'yyyy-MM-dd' — also sets the weekday / day-of-month
  end: string | null // last scheduled date (inclusive), null = still repeating
  skip: string[] // scheduled dates whose copy was deleted or converted
}

/** Ongoing work tracked by progress. Lives in the day it was started and shows on every day
 *  from then until it reaches 100% (`doneOn`); while open, up to today. Deleting removes it everywhere. */
export interface ProcessItem extends BaseItem {
  type: 'process'
  text: string
  progress: number // 0–100
  doneOn: string | null // 'yyyy-MM-dd' it reached 100%
  /** Place in a day's processes list, once reordered (they live in different days, so `order` can't say).
   *  Missing = after the ranked ones, oldest first. */
  rank?: number
  /** Days it's set aside, oldest first: paused from `from` up to (not including) `to`; `to` null = until resumed. */
  pauses?: { from: string; to: string | null }[]
}

export interface GoalItem extends BaseItem {
  type: 'goal'
  text: string
  done: boolean
}

export type Item = TaskItem | NoteItem | EventItem | SessionItem | RoutineItem | ProcessItem | GoalItem
export type ItemType = Item['type']

/** An item's own fields, without its identity/position (id, container, order, project). */
export type ItemFields = Item extends infer T
  ? T extends Item
    ? Omit<T, 'id' | 'container' | 'order' | 'slot' | 'projectId'>
    : never
  : never

/** An item copied or cut with the right-click menu / ⌘C / ⌘X. */
export interface Clipboard {
  fields: ItemFields
  projectId: string | null
  /** Plain text also written to the system clipboard, to recognise our own paste. */
  text: string
}

/** Which row is being edited. id = existing item; id null = new row after `afterId` (null = at the end). */
export interface Editing {
  /** New row from a click on an empty one: open the type menu. */
  pick?: boolean
  /** New row started by typing on a selected empty one: what was typed. */
  seed?: string
  /** New row: the row it was started in. */
  slot?: number
  container: ContainerKey
  id: string | null
  afterId: string | null
}

// ─── Projects ──────────────────────────────────────────────────────────
export interface Project {
  id: string
  name: string
  color: string // key into PROJECT_COLORS
  deleted: boolean
}
