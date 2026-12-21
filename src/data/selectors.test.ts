import { describe, expect, it } from 'vitest'
import {
  compareDayItems,
  noteDate,
  selectItem,
  selectItemsInRange,
  selectNotes,
  selectPlanItems,
  selectStint,
  selectStintTasks,
} from './selectors'
import { clock, deepFreeze, rule, task } from './test-helpers'
import type { Item, NoteItem, ProcessItem } from './types'

function process(id: string, start: string, overrides: Partial<ProcessItem> = {}): ProcessItem {
  return {
    type: 'process',
    id,
    order: 100,
    projectId: null,
    placement: { kind: 'day', date: start },
    text: id,
    progress: 10,
    doneOn: null,
    pauses: [],
    rank: null,
    startMin: 0,
    remind: false,
    ...overrides,
  }
}

function note(id: string, placement: NoteItem['placement'], startMin: number | null = null): NoteItem {
  const base = { type: 'note', id, order: 1000, projectId: null, title: id, body: { type: 'doc' } } as const
  return placement.kind === 'day' ? { ...base, placement, startMin: startMin ?? 0 } : { ...base, placement, startMin: null }
}

const state = (items: readonly Item[], rules = [rule({ startDate: '2026-12-20' })]) => ({ items, rules })

describe('selectItemsInRange', () => {
  it('maps every day of the range, empty days included', () => {
    const result = selectItemsInRange(state([task('a', '2026-12-02')]), '2026-12-01', '2026-12-03', '2026-12-13')
    expect([...result.keys()]).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(result.get('2026-12-01')).toEqual([])
    expect(result.get('2026-12-02')?.map((item) => item.id)).toEqual(['a'])
  })

  it('adds routine copies and shown processes', () => {
    const items = [task('a', '2026-12-12'), process('p', '2026-12-10')]
    const result = selectItemsInRange(state(items, [rule({ startDate: '2026-12-12' })]), '2026-12-12', '2026-12-13', '2026-12-13')
    expect(result.get('2026-12-12')?.map((item) => item.id).sort()).toEqual(['a', 'p', 'r1:2026-12-12'])
    expect(result.get('2026-12-13')?.map((item) => item.id).sort()).toEqual(['p', 'r1:2026-12-13'])
  })

  it('carries an open process over every day through today only', () => {
    const result = selectItemsInRange(state([process('p', '2026-12-10')]), '2026-12-09', '2026-12-15', '2026-12-12')
    const shown = [...result].filter(([, items]) => items.length > 0).map(([date]) => date)
    expect(shown).toEqual(['2026-12-10', '2026-12-11', '2026-12-12'])
  })

  it('sorts by start minute, then by order and id', () => {
    const items = [
      task('late', '2026-12-02', { startMin: 900 }),
      task('same-b', '2026-12-02', { order: 2000, startMin: 0 }),
      task('early', '2026-12-02', { startMin: 480 }),
      task('same-a', '2026-12-02', { order: 1000 }),
      task('same-a2', '2026-12-02', { order: 1000 }),
    ]
    const ids = selectItemsInRange(state(items), '2026-12-02', '2026-12-02', '2026-12-13').get('2026-12-02')?.map((i) => i.id)
    expect(ids).toEqual(['same-a', 'same-a2', 'same-b', 'early', 'late'])
  })

  it('puts ranked processes before unranked, then by start date, after other items at the same time', () => {
    const items = [
      process('unranked-new', '2026-12-11'),
      process('unranked-old', '2026-12-09'),
      process('rank-2', '2026-12-10', { rank: 2 }),
      process('rank-1', '2026-12-10', { rank: 1 }),
      task('plain', '2026-12-12'),
    ]
    const ids = selectItemsInRange(state(items), '2026-12-12', '2026-12-12', '2026-12-12').get('2026-12-12')?.map((i) => i.id)
    expect(ids).toEqual(['plain', 'rank-1', 'rank-2', 'unranked-old', 'unranked-new'])
  })

  it('gives a consistent order whichever way the items arrive', () => {
    const items = [task('b', '2026-12-02', { startMin: 60 }), process('p', '2026-12-02'), task('a', '2026-12-02')]
    const forward = [...items].sort(compareDayItems).map((i) => i.id)
    const backward = [...items].reverse().sort(compareDayItems).map((i) => i.id)
    expect(forward).toEqual(backward)
  })

  it('does not change its inputs', () => {
    const frozen = deepFreeze(state([task('a', '2026-12-02'), process('p', '2026-12-01')]))
    expect(() => selectItemsInRange(frozen, '2026-12-01', '2026-12-05', '2026-12-04')).not.toThrow()
  })
})

describe('selectItem', () => {
  it('finds a stored item and a generated routine copy', () => {
    const s = state([task('a', '2026-12-02')], [rule()])
    expect(selectItem(s, 'a')?.id).toBe('a')
    expect(selectItem(s, 'r1:2026-12-05')).toMatchObject({ type: 'routine', ruleDate: '2026-12-05' })
    expect(selectItem(s, 'missing')).toBeUndefined()
  })
})

describe('selectPlanItems', () => {
  it('returns one week or month, goals then notes then backlog', () => {
    const weekPlan = (key: string) => ({ kind: 'plan', scope: 'week', key }) as const
    const items: readonly Item[] = [
      { ...task('t', 'x'), placement: { ...weekPlan('2026-12-07'), section: 'backlog' }, startMin: null },
      note('n', { ...weekPlan('2026-12-07'), section: 'notes' }),
      {
        type: 'goal',
        id: 'g',
        order: 1000,
        projectId: null,
        placement: { ...weekPlan('2026-12-07'), section: 'goals' },
        text: 'g',
        done: false,
      },
      note('other-week', { ...weekPlan('2026-12-14'), section: 'notes' }),
    ]
    expect(selectPlanItems(state(items), 'week', '2026-12-07').map((i) => i.id)).toEqual(['g', 'n', 't'])
    expect(selectPlanItems(state(items), 'month', '2026-12')).toEqual([])
  })
})

describe('selectStintTasks', () => {
  it('returns the tasks of one Stint in order', () => {
    const inStint = (id: string, stintId: string, order: number): Item => ({
      ...task(id, 'x'),
      order,
      placement: { kind: 'stint', stintId },
      startMin: null,
    })
    const items = [inStint('b', 's1', 2000), inStint('a', 's1', 1000), inStint('c', 's2', 1000)]
    expect(selectStintTasks(state(items), 's1').map((t) => t.id)).toEqual(['a', 'b'])
  })
})

describe('selectNotes', () => {
  it('lists every note, newest day first, plan notes at the start of their week or month', () => {
    const items = [
      note('old', { kind: 'day', date: '2026-11-01' }),
      note('new', { kind: 'day', date: '2026-12-10' }),
      note('week', { kind: 'plan', scope: 'week', key: '2026-12-07', section: 'notes' }),
      note('month', { kind: 'plan', scope: 'month', key: '2026-12', section: 'notes' }),
    ]
    expect(selectNotes(state(items)).map((n) => n.id)).toEqual(['new', 'week', 'month', 'old'])
    expect(noteDate(items[3])).toBe('2026-12-01')
  })
})

describe('selectStint', () => {
  const live: Item = {
    type: 'stint',
    id: 's1',
    order: 1,
    projectId: null,
    placement: { kind: 'day', date: '2026-12-13' },
    title: null,
    startMin: 600,
    endMin: null,
    focusedMin: 0,
    status: 'running',
    notes: null,
  }

  it('returns the live Stint with its clock', () => {
    const c = clock('2026-12-13T09:00:00.000Z')
    expect(selectStint(state([live]), c)).toEqual({ item: live, clock: c })
  })

  it('returns nothing without a clock or without a matching Stint', () => {
    expect(selectStint(state([live]), null)).toBeUndefined()
    expect(selectStint(state([]), clock('2026-12-13T09:00:00.000Z'))).toBeUndefined()
  })
})
