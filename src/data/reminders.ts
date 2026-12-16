import type { ReminderItem } from './types'

/** The fields a reminder edit may change. */
export type ReminderPatch = Partial<Pick<ReminderItem, 'text' | 'startMin'>>

const LAST_MINUTE = 1439

/** A reminder with a patch applied: the text kept as typed, the time kept inside the day. Same object when unchanged. */
export function applyReminderPatch(reminder: ReminderItem, patch: ReminderPatch): ReminderItem {
  const { text = reminder.text } = patch
  const startMin = Math.min(LAST_MINUTE, Math.max(0, patch.startMin ?? reminder.startMin))
  return text === reminder.text && startMin === reminder.startMin ? reminder : { ...reminder, text, startMin }
}
