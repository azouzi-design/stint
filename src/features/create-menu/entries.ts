import type { BindingId } from '@/app'
import type { CreatableType } from '@/data'
import { dayFullLabel, formatMinutes, type DateKey, type Minutes } from '@/lib/dates'

/** One row of the create menu. */
export interface CreateMenuEntry {
  readonly type: CreatableType
  readonly label: string
  readonly binding: BindingId
}

const ENTRIES: readonly CreateMenuEntry[] = [
  { type: 'stint', label: 'create Stint', binding: 'createMenu.stint' },
  { type: 'task', label: 'create Task', binding: 'createMenu.task' },
  { type: 'note', label: 'create Note', binding: 'createMenu.note' },
  { type: 'event', label: 'create Event', binding: 'createMenu.event' },
  { type: 'reminder', label: 'create Reminder', binding: 'createMenu.reminder' },
]

/** The menu rows in order; the Stint row is left out while a Stint is running or paused. */
export function createMenuEntries(stintLive: boolean): readonly CreateMenuEntry[] {
  return stintLive ? ENTRIES.filter((entry) => entry.type !== 'stint') : ENTRIES
}

/** The menu's accessible name: `Create on Wednesday 16 December at 11:15`. */
export function createMenuLabel(date: DateKey, minute: Minutes): string {
  return `Create on ${dayFullLabel(date)} at ${formatMinutes(minute)}`
}
