import { beforeEach, describe, expect, it } from 'vitest'
import {
  createItem,
  loadFixture,
  removeRoutineDay,
  setRoutineDone,
  stopRoutineAfter,
  updateNote,
  updateProcess,
  updateReminder,
  updateRoutine,
} from './actions'
import { useDataStore } from './data-store'
import { checkFixture } from './fixtures/check-fixture'
import { compactItems } from './fixtures/scenarios'
import { useSessionStore } from './session-store'
import { deepFreeze } from './test-helpers'
import type { Fixture } from './types'

const NOW = new Date(2026, 11, 16, 10, 30)

/** The store's data as a fixture; `emptyDays` is a promise about fixtures, not about later edits. */
function current(): Fixture {
  const { projects, items, rules } = useDataStore.getState()
  return { projects, items, rules, clock: useSessionStore.getState().clock, emptyDays: [] }
}

describe('compact item actions (covers: AC-19)', () => {
  beforeEach(() => loadFixture(compactItems(NOW), NOW))

  it('keeps the data valid through a run of edits without mutating', () => {
    deepFreeze(useDataStore.getState().items)
    deepFreeze(useDataStore.getState().rules)
    setRoutineDone('rule-stretch:2026-12-16', true)
    updateRoutine('rule-stretch:2026-12-16', { text: 'Stretch and breathe' })
    updateRoutine('rule-stretch:2026-12-18', { repeat: 'weekly' })
    updateRoutine('rule-bills:2026-11-30', { text: 'Invoices' })
    stopRoutineAfter('rule-weekly-review:2026-12-18')
    removeRoutineDay('rule-stretch:2026-12-16')
    updateProcess('proc-learn', { progress: 100 })
    updateProcess('compact-process', { progress: 90 })
    updateReminder('compact-reminder', { text: 'Call', startMin: 900 })
    updateNote('compact-note', { title: 'Ideas' })
    createItem('reminder', '2026-12-16', 600)
    expect(checkFixture(current())).toEqual([])
  })

  it('stores a generated copy when it is checked and leaves the others alone', () => {
    const before = useDataStore.getState().items
    setRoutineDone('rule-stretch:2026-12-16', true)
    const after = useDataStore.getState().items
    expect(after).toHaveLength(before.length + 1)
    expect(after.at(-1)).toMatchObject({ id: 'rule-stretch:2026-12-16', done: true })
  })

  it('ignores an id no rule schedules', () => {
    const before = useDataStore.getState().items
    setRoutineDone('rule-weekly-review:2026-12-16', true)
    updateRoutine('nope:2026-12-16', { text: 'x' })
    expect(useDataStore.getState().items).toBe(before)
  })
})
