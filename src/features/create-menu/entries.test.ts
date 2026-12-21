import { describe, expect, it } from 'vitest'
import { createMenuEntries, createMenuLabel } from './entries'

describe('createMenuEntries', () => {
  it('lists Stint, Task, Note, Event and Reminder in that order with S, T, N, E, R bindings', () => {
    expect(createMenuEntries(false).map(({ label, binding }) => [label, binding])).toEqual([
      ['create Stint', 'createMenu.stint'],
      ['create Task', 'createMenu.task'],
      ['create Note', 'createMenu.note'],
      ['create Event', 'createMenu.event'],
      ['create Reminder', 'createMenu.reminder'],
    ])
  })

  it('leaves the Stint row out while a Stint is live', () => {
    expect(createMenuEntries(true).map((entry) => entry.type)).toEqual(['task', 'note', 'event', 'reminder'])
  })
})

describe('createMenuLabel', () => {
  it('names the full day and the 24 hour time', () => {
    expect(createMenuLabel('2026-12-16', 675)).toBe('Create on Wednesday 16 December at 11:15')
    expect(createMenuLabel('2026-12-14', 0)).toBe('Create on Monday 14 December at 00:00')
  })
})
