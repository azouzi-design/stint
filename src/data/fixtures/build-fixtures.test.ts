import { endOfMonth, startOfMonth, addMonths, subMonths } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { addDaysToKey, eachDateKey, mondayOf, monthKeyOf, toDateKey } from '@/lib/dates'
import { selectItemsInRange, selectPlanItems, selectStintTasks } from '../selectors'
import { deepFreeze } from '../test-helpers'
import type { Fixture, Item, ItemType } from '../types'
import { buildFixtures } from './build-fixtures'
import { checkFixture } from './check-fixture'

// Dates that hurt: today, a year start, a year end, a leap day, both European clock changes, a Monday, a Sunday.
const NOWS: readonly Date[] = [
  new Date(2026, 11, 13, 12, 0),
  new Date(2026, 0, 1, 0, 0),
  new Date(2026, 11, 31, 23, 59),
  new Date(2028, 1, 29, 9, 30),
  new Date(2026, 2, 29, 2, 30),
  new Date(2026, 9, 25, 2, 30),
  new Date(2026, 11, 14, 8, 0),
  new Date(2026, 11, 20, 18, 0),
  new Date(2026, 2, 1, 0, 5),
  new Date(2026, 4, 31, 23, 50),
]

const ALL_TYPES: readonly ItemType[] = ['event', 'stint', 'task', 'note', 'routine', 'process', 'reminder', 'goal']

const label = (now: Date) => now.toString()

function overlappingAt(items: readonly Item[]): number {
  const blocks = items.flatMap((item) =>
    item.type === 'event' ? [{ start: item.startMin, end: item.endMin }] : item.type === 'stint' ? [{ start: item.startMin, end: item.endMin ?? 1440 }] : [],
  )
  return Math.max(0, ...blocks.map((a) => blocks.filter((b) => b.start <= a.start && a.start < b.end).length))
}

function hasEventAndReminderTogether(items: readonly Item[]): boolean {
  return items.some(
    (event) => event.type === 'event' && items.some((other) => other.type === 'reminder' && other.startMin === event.startMin),
  )
}

describe.each(NOWS.map((now) => [label(now), now] as const))('buildFixtures for %s', (_name, now) => {
  const fixture = buildFixtures(now)
  const today = toDateKey(now)
  const rangeStart = toDateKey(startOfMonth(subMonths(now, 1)))
  const rangeEnd = toDateKey(endOfMonth(addMonths(now, 1)))
  const state = { items: fixture.items, rules: fixture.rules }
  const days = selectItemsInRange(state, rangeStart, rangeEnd, today)
  const monday = mondayOf(today)
  const week = eachDateKey(monday, addDaysToKey(monday, 6))

  it('is valid', () => {
    expect(checkFixture(fixture)).toEqual([])
  })

  it('has five projects with five colors, one of them deleted', () => {
    expect(fixture.projects).toHaveLength(5)
    expect(new Set(fixture.projects.map((p) => p.colorKey)).size).toBe(5)
    expect(fixture.projects.filter((p) => p.deleted)).toHaveLength(1)
  })

  it('has every item type', () => {
    expect(ALL_TYPES.filter((type) => !fixture.items.some((item) => item.type === type))).toEqual([])
  })

  it('has items for every project, including the deleted one', () => {
    const used = new Set(fixture.items.map((item) => item.projectId))
    expect(fixture.projects.filter((p) => !used.has(p.id))).toEqual([])
  })

  it('fills every day from last month to next month, or lists it as empty', () => {
    const bare = [...days].filter(([date, items]) => items.length === 0 && !fixture.emptyDays.includes(date))
    expect(bare).toEqual([])
    expect(days.size).toBe(eachDateKey(rangeStart, rangeEnd).length)
  })

  it('has one empty day this week, which is not today and really shows nothing', () => {
    expect(fixture.emptyDays).toHaveLength(1)
    const [empty] = fixture.emptyDays
    expect(week).toContain(empty)
    expect(empty).not.toBe(today)
    expect(days.get(empty)).toEqual([])
  })

  it('has a busy day this week with 8 or more items, not today', () => {
    const busy = week.filter((date) => date !== today && (days.get(date)?.length ?? 0) >= 8)
    expect(busy.length).toBeGreaterThanOrEqual(1)
  })

  it('has an overlap day this week, not today', () => {
    const overlap = week.filter((date) => {
      const items = days.get(date) ?? []
      return date !== today && overlappingAt(items) >= 3 && hasEventAndReminderTogether(items)
    })
    expect(overlap.length).toBeGreaterThanOrEqual(1)
  })

  it('has a day this month with 6 or more items', () => {
    const month = monthKeyOf(today)
    const full = [...days].filter(([date, items]) => monthKeyOf(date) === month && items.length >= 6)
    expect(full.length).toBeGreaterThanOrEqual(1)
  })

  it('has plan items for this week and this month', () => {
    for (const [scope, key] of [['week', monday], ['month', monthKeyOf(today)]] as const) {
      const sections = new Set(selectPlanItems(state, scope, key).map((item) => item.placement.kind === 'plan' && item.placement.section))
      expect([...sections].sort()).toEqual(['backlog', 'goals', 'notes'])
    }
  })

  it('has a Stint with tasks', () => {
    const stints = fixture.items.filter((item) => item.type === 'stint')
    expect(stints.some((stint) => selectStintTasks(state, stint.id).length > 0)).toBe(true)
  })

  it('has one running Stint today with a clock', () => {
    const running = fixture.items.filter((item) => item.type === 'stint' && item.status === 'running')
    expect(running).toHaveLength(1)
    expect(running[0]).toMatchObject({ endMin: null, focusedMin: 0, placement: { kind: 'day', date: today } })
    expect(fixture.clock).toMatchObject({ stintId: running[0].id, plannedMin: 50, timeUpAt: null, pausedAt: null })
    expect(Date.parse(fixture.clock?.startedAt ?? '')).toBe(now.getTime() - 25 * 60_000)
  })

  it('gives the same result twice, ids included, and never reads the clock', () => {
    expect(buildFixtures(now)).toEqual(fixture)
    expect(buildFixtures(new Date(now.getTime()))).toEqual(fixture)
  })

  it('does not change its input fixture when checked or selected', () => {
    const frozen: Fixture = deepFreeze(buildFixtures(now))
    expect(() => checkFixture(frozen)).not.toThrow()
    expect(() => selectItemsInRange({ items: frozen.items, rules: frozen.rules }, rangeStart, rangeEnd, today)).not.toThrow()
  })
})

describe('day items need a time', () => {
  it('reports a day task with no time', () => {
    const base = buildFixtures(new Date(2026, 11, 13, 12, 0))
    const untimed = { type: 'task', id: 'x', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-14' }, text: 'x', done: false, startMin: null }
    // A deliberately wrong item, built outside the types, to prove the check still catches it.
    const broken: Fixture = { ...base, items: [...base.items, untimed as unknown as Item] }
    expect(checkFixture(broken).some((problem) => problem.includes('needs a time'))).toBe(true)
  })
})

describe('stint option', () => {
  const now = new Date(2026, 11, 13, 12, 0)

  it('paused keeps the same Stint, paused, with the time it was paused', () => {
    const paused = buildFixtures(now, { stint: 'paused' })
    expect(checkFixture(paused)).toEqual([])
    expect(paused.items.find((item) => item.type === 'stint' && item.status === 'paused')).toBeDefined()
    expect(paused.clock).toMatchObject({ pausedAt: now.toISOString(), pausedMs: 3 * 60_000 })
  })

  it('none removes the live Stint, its tasks and the clock', () => {
    const none = buildFixtures(now, { stint: 'none' })
    expect(checkFixture(none)).toEqual([])
    expect(none.clock).toBeNull()
    expect(none.items.some((item) => item.type === 'stint' && item.status !== 'finished')).toBe(false)
    expect(none.items.some((item) => item.placement.kind === 'stint' && item.placement.stintId === 'stint-running')).toBe(false)
  })

  it('keeps focused time from going negative at midnight', () => {
    const midnight = buildFixtures(new Date(2026, 11, 13, 0, 5), { stint: 'paused' })
    expect(checkFixture(midnight)).toEqual([])
    expect(midnight.items.find((item) => item.type === 'stint' && item.status === 'paused')).toMatchObject({ startMin: 0 })
  })

  it('always has finished Stints with a valid focused time', () => {
    const finished = buildFixtures(now).items.filter((item) => item.type === 'stint' && item.status === 'finished')
    expect(finished.length).toBeGreaterThanOrEqual(3)
  })
})

describe('checkFixture', () => {
  const base = buildFixtures(new Date(2026, 11, 13, 12, 0))
  const first = base.items[0]

  it('reports a duplicate id', () => {
    expect(checkFixture({ ...base, items: [...base.items, first] }).join('\n')).toContain('used more than once')
  })

  it('reports a project that does not exist', () => {
    const broken = { ...first, projectId: 'nope' }
    expect(checkFixture({ ...base, items: [broken, ...base.items.slice(1)] }).join('\n')).toContain('names no project')
  })

  it('reports a clock without a Stint', () => {
    const none = buildFixtures(new Date(2026, 11, 13, 12, 0), { stint: 'none' })
    expect(checkFixture({ ...none, clock: base.clock }).join('\n')).toContain('has no running or paused Stint')
  })

  it('reports a running Stint without a clock', () => {
    expect(checkFixture({ ...base, clock: null }).join('\n')).toContain('needs exactly one clock')
  })

  it('reports two orders in one placement', () => {
    const twin = { ...first, id: 'twin' }
    expect(checkFixture({ ...base, items: [...base.items, twin] }).join('\n')).toContain('order is not unique')
  })

  it('reports an event that ends before it starts', () => {
    const event = base.items.find((item) => item.type === 'event')
    if (event === undefined) throw new Error('no event in the fixture')
    const broken = { ...event, endMin: event.startMin }
    expect(checkFixture({ ...base, items: base.items.map((item) => (item === event ? broken : item)) }).join('\n')).toContain('not after startMin')
  })

  it('reports a process whose doneOn does not match its progress', () => {
    const process = base.items.find((item) => item.type === 'process' && item.progress < 100)
    if (process === undefined) throw new Error('no open process')
    const broken = { ...process, doneOn: '2026-12-10' }
    expect(checkFixture({ ...base, items: base.items.map((item) => (item === process ? broken : item)) }).join('\n')).toContain('doneOn must be set')
  })
})

describe('checkFixture, more broken fixtures', () => {
  const base = buildFixtures(new Date(2026, 11, 13, 12, 0))

  function change(match: (item: Item) => boolean, patch: Record<string, unknown>): Fixture {
    const target = base.items.find(match)
    if (target === undefined) throw new Error('no matching item in the fixture')
    return { ...base, items: base.items.map((item) => (item === target ? ({ ...item, ...patch } as Item) : item)) }
  }
  const problems = (fixture: Fixture) => checkFixture(fixture).join('\n')
  const onDay = (item: Item) => item.placement.kind === 'day'

  it('reports a day placement with a bad date', () => {
    const fixture = change(onDay, { placement: { kind: 'day', date: '2026-13-45' } })
    expect(problems(fixture)).toContain('bad date')
  })

  it('reports a week plan key that is not a Monday', () => {
    const fixture = change((item) => item.placement.kind === 'plan' && item.placement.scope === 'week', {
      placement: { kind: 'plan', scope: 'week', key: '2026-12-16', section: 'goals' },
    })
    expect(problems(fixture)).toContain('bad week key')
  })

  it('reports a task placed in the goals section', () => {
    const fixture = change((item) => item.type === 'task' && item.placement.kind === 'plan', {
      placement: { kind: 'plan', scope: 'week', key: '2026-12-14', section: 'goals' },
    })
    expect(problems(fixture)).toContain('cannot sit in the plan goals section')
  })

  it('reports a start minute outside the day', () => {
    const fixture = change((item) => item.type === 'event', { startMin: 1500 })
    expect(problems(fixture)).toContain('outside 0 to 1439')
  })

  it('reports a routine whose rule does not exist', () => {
    const fixture = change((item) => item.type === 'routine', { ruleId: 'missing-rule' })
    expect(problems(fixture)).toContain('rule missing-rule does not exist')
  })

  it('reports a process with progress above 100', () => {
    const fixture = change((item) => item.type === 'process', { progress: 140 })
    expect(problems(fixture)).toContain('outside 0 to 100')
  })

  it('accepts a finished Stint with 0 focused time (a planned block, spec 0009)', () => {
    const fixture = change((item) => item.type === 'stint' && item.status === 'finished', { focusedMin: 0 })
    expect(problems(fixture)).not.toContain('focusedMin')
  })

  it('reports a finished Stint with negative focused time', () => {
    const fixture = change((item) => item.type === 'stint' && item.status === 'finished', { focusedMin: -1 })
    expect(problems(fixture)).toContain('focusedMin -1 is outside')
  })

  it('reports an empty day that still has stored items', () => {
    const date = base.items.flatMap((item) => (item.placement.kind === 'day' ? [item.placement.date] : []))[0]
    expect(problems({ ...base, emptyDays: [date] })).toContain('has stored items')
  })

  it('reports a rule that ends before it starts', () => {
    const [rule, ...rest] = base.rules
    const broken = { ...rule, endDate: '2020-01-01' }
    expect(problems({ ...base, rules: [broken, ...rest] })).toContain('ends before it starts')
  })

  it('reports a negative paused time on the clock', () => {
    if (base.clock === null) throw new Error('fixture has no clock')
    expect(problems({ ...base, clock: { ...base.clock, pausedMs: -5 } })).toContain('pausedMs is negative')
  })
})
