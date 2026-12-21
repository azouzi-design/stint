import { beforeEach, describe, expect, it } from 'vitest'
import {
  createItem,
  findPopupItem,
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

describe('findPopupItem (spec 0012 AC-8)', () => {
  beforeEach(() => loadFixture(compactItems(NOW), NOW))

  it('finds each compact item, and a routine copy that was never stored', () => {
    expect(findPopupItem('compact-task')?.type).toBe('task')
    expect(findPopupItem('compact-reminder')?.type).toBe('reminder')
    expect(findPopupItem('compact-note')?.type).toBe('note')
    expect(findPopupItem('proc-learn')?.type).toBe('process')
    expect(findPopupItem('rule-stretch:2026-12-18')).toMatchObject({ type: 'routine', ruleDate: '2026-12-18' })
  })

  it('has no popup for a goal, an unknown id or a day the routine does not schedule', () => {
    const goal = useDataStore.getState().items.find((item) => item.type === 'goal')
    expect(goal).toBeDefined()
    expect(findPopupItem(goal?.id ?? '')).toBeUndefined()
    expect(findPopupItem('nope')).toBeUndefined()
    expect(findPopupItem('rule-weekly-review:2026-12-16')).toBeUndefined()
  })
})

describe('writes aimed at the wrong thing (spec 0012 AC-19)', () => {
  beforeEach(() => loadFixture(compactItems(NOW), NOW))

  it('change nothing for another type or an unknown id', () => {
    const { items, rules } = useDataStore.getState()
    updateProcess('compact-task', { progress: 50 })
    updateReminder('compact-note', { text: 'x' })
    updateNote('compact-reminder', { title: 'x' })
    updateProcess('nope', { progress: 50 })
    stopRoutineAfter('nope:2026-12-16')
    removeRoutineDay('compact-task')
    expect(useDataStore.getState().items).toBe(items)
    expect(useDataStore.getState().rules).toBe(rules)
  })

  it('never brings back a removed day, even by checking it', () => {
    removeRoutineDay('rule-stretch:2026-12-18')
    setRoutineDone('rule-stretch:2026-12-18', true)
    expect(findPopupItem('rule-stretch:2026-12-18')).toBeUndefined()
    expect(checkFixture(current())).toEqual([])
  })
})

describe('checkFixture on compact items (spec 0012 AC-19)', () => {
  const base = compactItems(NOW)
  const problems = (change: Partial<Fixture>) => checkFixture({ ...base, emptyDays: [], ...change })

  it('reports a stored routine copy that no longer matches its rule', () => {
    const items = base.items.map((item) => (item.type === 'routine' ? { ...item, remind: !item.remind } : item))
    expect(problems({ items }).some((problem) => problem.includes('does not match'))).toBe(true)
  })

  it('reports an anchor date after the start date', () => {
    const rules = base.rules.map((each) => (each.id === 'rule-bills' ? { ...each, anchorDate: '2027-01-31' } : each))
    expect(problems({ rules })).toContain('rule rule-bills: anchorDate is not on or before startDate')
  })

  it('reports a process finished before it started', () => {
    const items = base.items.map((item) =>
      item.id === 'compact-process' && item.type === 'process' ? { ...item, doneOn: '2026-01-01' } : item,
    )
    expect(problems({ items }).some((problem) => problem.includes('done before it started'))).toBe(true)
  })
})
