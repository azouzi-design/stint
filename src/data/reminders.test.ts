import { describe, expect, it } from 'vitest'
import { applyReminderPatch } from './reminders'
import { deepFreeze } from './test-helpers'
import type { ReminderItem } from './types'

const reminder: ReminderItem = deepFreeze({
  type: 'reminder',
  id: 'm1',
  order: 0,
  projectId: null,
  placement: { kind: 'day', date: '2026-12-16' },
  text: 'Call',
  startMin: 600,
})

describe('applyReminderPatch', () => {
  it('keeps the text as typed and the time inside the day', () => {
    expect(applyReminderPatch(reminder, { text: ' Call ' }).text).toBe(' Call ')
    expect(applyReminderPatch(reminder, { startMin: 2000 }).startMin).toBe(1439)
    expect(applyReminderPatch(reminder, { startMin: -5 }).startMin).toBe(0)
  })

  it('returns the same object when nothing changes', () => {
    expect(applyReminderPatch(reminder, { text: 'Call', startMin: 600 })).toBe(reminder)
  })
})
