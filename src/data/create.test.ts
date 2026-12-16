import { beforeEach, describe, expect, it } from 'vitest'
import { createItem, loadFixture } from './actions'
import { buildNewItem, nextOrderOn } from './create'
import { useDataStore } from './data-store'
import { buildFixtures } from './fixtures/build-fixtures'
import { checkFixture } from './fixtures/check-fixture'
import { compareDayItems } from './selectors'
import { deepFreeze, task } from './test-helpers'
import type { Item, ProcessItem, RoutineItem } from './types'

const DAY = '2026-12-16'
const NOW = new Date(2026, 11, 16, 10, 30)

describe('buildNewItem', () => {
  it('builds a reminder with an empty message and no project (spec 0012 AC-17)', () => {
    expect(buildNewItem('reminder', DAY, 870, 'n1', 2)).toEqual({
      type: 'reminder',
      id: 'n1',
      order: 2,
      projectId: null,
      placement: { kind: 'day', date: DAY },
      startMin: 870,
      text: '',
    })
  })

  it('builds an untitled task at the minute, with no project', () => {
    expect(buildNewItem('task', DAY, 675, 'n1', 3)).toEqual({
      type: 'task',
      id: 'n1',
      order: 3,
      projectId: null,
      placement: { kind: 'day', date: DAY },
      text: '',
      done: false,
      startMin: 675,
    })
  })

  it('builds a note with one empty paragraph', () => {
    expect(buildNewItem('note', DAY, 0, 'n1', 0)).toEqual({
      type: 'note',
      id: 'n1',
      order: 0,
      projectId: null,
      placement: { kind: 'day', date: DAY },
      title: '',
      body: { type: 'doc', content: [{ type: 'paragraph' }] },
      startMin: 0,
    })
  })

  it('builds a one hour event', () => {
    expect(buildNewItem('event', DAY, 540, 'n1', 0)).toEqual({
      type: 'event',
      id: 'n1',
      order: 0,
      projectId: null,
      placement: { kind: 'day', date: DAY },
      title: '',
      startMin: 540,
      endMin: 600,
      link: null,
      notes: null,
      repeat: null,
    })
  })

  it('builds a finished one hour Stint with 0 focus', () => {
    expect(buildNewItem('stint', DAY, 540, 'n1', 0)).toEqual({
      type: 'stint',
      id: 'n1',
      order: 0,
      projectId: null,
      placement: { kind: 'day', date: DAY },
      title: null,
      status: 'finished',
      startMin: 540,
      endMin: 600,
      focusedMin: 0,
      notes: null,
    })
  })

  it('caps the end at midnight', () => {
    expect(buildNewItem('event', DAY, 1425, 'n1', 0)).toMatchObject({ startMin: 1425, endMin: 1440 })
    expect(buildNewItem('stint', DAY, 1410, 'n1', 0)).toMatchObject({ startMin: 1410, endMin: 1440 })
  })

  it('makes items the fixture checker accepts', () => {
    const items = (['stint', 'task', 'note', 'event'] as const).map((type, order) =>
      buildNewItem(type, DAY, 1425, `n${order}`, order),
    )
    expect(checkFixture({ projects: [], items, rules: [], clock: null, emptyDays: [] })).toEqual([])
  })
})

describe('nextOrderOn', () => {
  const routine: RoutineItem = {
    type: 'routine',
    id: 'r',
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date: DAY },
    text: 'Stretch',
    done: false,
    repeat: 'daily',
    startMin: 0,
    remind: false,
    ruleId: 'rule',
    ruleDate: DAY,
  }
  const process: ProcessItem = {
    type: 'process',
    id: 'p',
    order: 900,
    projectId: null,
    placement: { kind: 'day', date: DAY },
    text: 'Write',
    progress: 0,
    doneOn: null,
    pauses: [],
    rank: null,
    startMin: 0,
    remind: false,
  }

  it('is 0 on an empty day', () => {
    expect(nextOrderOn([], DAY)).toBe(0)
    expect(nextOrderOn([task('a', '2026-12-17', { order: 7 })], DAY)).toBe(0)
  })

  it('is one more than the highest order on that day', () => {
    const items = [task('a', DAY, { order: 2 }), task('b', DAY, { order: 5 }), task('c', '2026-12-17', { order: 40 })]
    expect(nextOrderOn(items, DAY)).toBe(6)
  })

  it('leaves out processes and routine copies', () => {
    expect(nextOrderOn([task('a', DAY, { order: 1 }), routine, process], DAY)).toBe(2)
  })
})

describe('where a new item sorts among others at the same minute (covers: AC-4)', () => {
  const stored = (order: number) => task('stored', DAY, { startMin: 450, order })
  const copy: RoutineItem = {
    type: 'routine',
    id: 'copy',
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date: DAY },
    text: 'Stretch',
    done: false,
    repeat: 'daily',
    startMin: 450,
    remind: false,
    ruleId: 'rule',
    ruleDate: DAY,
  }
  const ongoing: ProcessItem = {
    type: 'process',
    id: 'ongoing',
    order: 0,
    projectId: null,
    placement: { kind: 'day', date: DAY },
    text: 'Write',
    progress: 0,
    doneOn: null,
    pauses: [],
    rank: null,
    startMin: 450,
    remind: false,
  }
  const sortedIds = (items: readonly Item[]) => {
    const created = buildNewItem('task', DAY, 450, 'new', nextOrderOn(items, DAY))
    return [...items, created].sort(compareDayItems).map((item) => item.id)
  }

  it('goes after stored items and before processes', () => {
    expect(sortedIds([ongoing, stored(2)])).toEqual(['stored', 'new', 'ongoing'])
  })

  it('goes before a routine copy while the stored orders are under 1000', () => {
    expect(sortedIds([copy, stored(2)])).toEqual(['stored', 'new', 'copy'])
  })

  it('goes after a routine copy once the stored orders reach 1000', () => {
    expect(sortedIds([copy, stored(2000)])).toEqual(['copy', 'stored', 'new'])
  })
})

describe('createItem', () => {
  beforeEach(() => loadFixture(buildFixtures(NOW), NOW))

  it('adds one item and replaces the array without touching old items', () => {
    const before = deepFreeze(useDataStore.getState().items)
    const id = createItem('task', DAY, 675)
    const after = useDataStore.getState().items
    expect(after).not.toBe(before)
    expect(after).toHaveLength(before.length + 1)
    before.forEach((item, index) => expect(after[index]).toBe(item))
    expect(after.at(-1)).toMatchObject({ id, type: 'task', startMin: 675, placement: { kind: 'day', date: DAY } })
  })

  it('gives each item a new id and the next order on its day', () => {
    const items = useDataStore.getState().items
    const expected = nextOrderOn(items, DAY)
    const first = createItem('note', DAY, 600)
    const second = createItem('event', DAY, 600)
    expect(first).not.toBe(second)
    const find = (id: string): Item | undefined => useDataStore.getState().items.find((item) => item.id === id)
    expect(find(first)?.order).toBe(expected)
    expect(find(second)?.order).toBe(expected + 1)
  })

  it('keeps the fixture valid, Stint clock included', () => {
    createItem('stint', DAY, 1425)
    const fixture = buildFixtures(NOW)
    const { items } = useDataStore.getState()
    expect(checkFixture({ ...fixture, items })).toEqual([])
  })
})
