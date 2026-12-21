import { beforeEach, describe, expect, it } from 'vitest'
import { addStintTask, deleteItem, findPopupItem, loadFixture, updateStint, updateTask } from './actions'
import { useDataStore } from './data-store'
import { checkFixture } from './fixtures/check-fixture'
import { pausedStint, stintDetails } from './fixtures/scenarios'
import { selectStintTaskCounts } from './stint'
import { useSessionStore } from './session-store'
import { deepFreeze } from './test-helpers'

const NOW = new Date(2026, 11, 16, 10, 30)
const items = () => useDataStore.getState().items
const tasksOf = (id: string) => items().filter((item) => item.placement.kind === 'stint' && item.placement.stintId === id)
const problems = () => {
  const { projects, rules, emptyDays } = useDataStore.getState()
  return checkFixture({ projects, rules, emptyDays, items: items(), clock: useSessionStore.getState().clock })
}

beforeEach(() => loadFixture(deepFreeze(stintDetails(NOW)), NOW))

describe('findPopupItem', () => {
  it('finds events and Stints, and nothing else', () => {
    expect(findPopupItem('stint-done-tasks')?.type).toBe('stint')
    const event = items().find((item) => item.type === 'event')
    expect(findPopupItem(event?.id ?? '')?.type).toBe('event')
    expect(findPopupItem('stint-done-tasks-task-1')).toBeUndefined()
  })
})

describe('Stint writes', () => {
  it('replace only the changed item', () => {
    const before = items()
    updateStint('stint-done-tasks', { title: 'New name' })
    const after = items()
    expect(after).not.toBe(before)
    expect(after.filter((item, index) => item !== before[index]).map((item) => item.id)).toEqual(['stint-done-tasks'])
  })

  it('leave the array alone when nothing changes or the id is another type', () => {
    const before = items()
    updateStint('stint-done-tasks', {})
    updateStint('stint-done-tasks-task-1', { title: 'x' })
    updateTask('stint-done-tasks', { text: 'x' })
    updateTask('missing', { done: true })
    expect(addStintTask('stint-done-tasks', '  ')).toBeUndefined()
    expect(addStintTask('missing', 'x')).toBeUndefined()
    expect(items()).toBe(before)
  })

  it('add a task at the end and check it off', () => {
    const id = addStintTask('stint-done-tasks', 'Last one') ?? ''
    expect(items().at(-1)).toMatchObject({ id, text: 'Last one', projectId: 'proj-research', order: 13_000 })
    const { done, total } = selectStintTaskCounts(items()).get('stint-done-tasks') ?? { done: 0, total: 0 }
    updateTask(id, { done: true })
    expect(selectStintTaskCounts(items()).get('stint-done-tasks')).toEqual({ done: done + 1, total })
    expect(problems()).toEqual([])
  })

  it('delete a finished Stint with its tasks, and write nothing afterwards', () => {
    deleteItem('stint-done-tasks')
    const after = items()
    expect(findPopupItem('stint-done-tasks')).toBeUndefined()
    expect(tasksOf('stint-done-tasks')).toEqual([])
    expect(addStintTask('stint-done-tasks', 'late')).toBeUndefined()
    updateTask('stint-done-tasks-task-1', { text: 'late' })
    expect(items()).toBe(after)
    expect(problems()).toEqual([])
  })

  it('refuse to delete the live Stint', () => {
    const before = items()
    deleteItem('stint-running')
    expect(items()).toBe(before)
    expect(problems()).toEqual([])
  })

  it('delete nothing but the Stint and its own tasks (AC-15, AC-17)', () => {
    const before = items()
    const gone = new Set(['stint-done-tasks', ...tasksOf('stint-done-tasks').map((item) => item.id)])
    // Another Stint holds tasks too, so a cascade that is too wide would show here.
    expect(tasksOf('stint-running').length).toBeGreaterThan(0)
    deleteItem('stint-done-tasks')
    expect(items()).toEqual(before.filter((item) => !gone.has(item.id)))
    expect(items().every((item) => before.includes(item))).toBe(true)
  })

  it('refuse to delete a paused Stint, even one the clock no longer points at (AC-15)', () => {
    loadFixture(deepFreeze(pausedStint(NOW)), NOW)
    const before = items()
    deleteItem('stint-running')
    expect(items()).toBe(before)
    useSessionStore.setState({ clock: null })
    deleteItem('stint-running')
    expect(items()).toBe(before)
  })

  it('refuse to delete a finished Stint the clock points at', () => {
    const { clock } = useSessionStore.getState()
    useSessionStore.setState({ clock: clock === null ? null : { ...clock, stintId: 'stint-done-2' } })
    const before = items()
    deleteItem('stint-done-2')
    expect(items()).toBe(before)
  })
})

describe('checkFixture', () => {
  it('reports a task left in a missing Stint and a live Stint without its clock', () => {
    const fixture = stintDetails(NOW)
    const orphaned = { ...fixture, items: fixture.items.filter((item) => item.id !== 'stint-done-tasks') }
    expect(checkFixture(orphaned).some((problem) => problem.includes('does not exist'))).toBe(true)
    expect(checkFixture({ ...fixture, clock: null }).some((problem) => problem.includes('needs exactly one clock'))).toBe(true)
  })
})
