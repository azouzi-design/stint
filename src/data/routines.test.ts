import { describe, expect, it } from 'vitest'
import { findRoutineCopy, isRoutineScheduled, routineCopies } from './routines'
import { deepFreeze, rule } from './test-helpers'
import type { Item, RoutineItem } from './types'

const dates = (copies: readonly RoutineItem[]) => copies.map((copy) => copy.placement.date)

function stored(ruleDate: string, overrides: Partial<RoutineItem> = {}): RoutineItem {
  return {
    type: 'routine',
    id: `r1:${ruleDate}`,
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date: ruleDate },
    text: 'Stretch',
    done: true,
    repeat: 'daily',
    startMin: null,
    ruleId: 'r1',
    ruleDate,
    ...overrides,
  }
}

describe('routineCopies', () => {
  it('gives a daily rule one copy per day', () => {
    const copies = routineCopies(rule(), [], '2026-12-03', '2026-12-05')
    expect(dates(copies)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05'])
    expect(copies[0]).toMatchObject({ id: 'r1:2026-12-03', done: false, order: 1000, ruleId: 'r1', ruleDate: '2026-12-03' })
  })

  it('takes placement, project, time, repeat and text from the rule', () => {
    const [copy] = routineCopies(rule({ text: 'Read', projectId: 'p1', startMin: 480 }), [], '2026-12-03', '2026-12-03')
    expect(copy).toMatchObject({ text: 'Read', projectId: 'p1', startMin: 480, repeat: 'daily' })
    expect(copy.placement).toEqual({ kind: 'day', date: '2026-12-03' })
  })

  it('puts a weekly rule on the weekday of its start date', () => {
    // 2026-12-02 is a Wednesday.
    const copies = routineCopies(rule({ repeat: 'weekly', startDate: '2026-12-02' }), [], '2026-12-01', '2026-12-17')
    expect(dates(copies)).toEqual(['2026-12-02', '2026-12-09', '2026-12-16'])
  })

  it('puts a monthly rule on the same day of the month', () => {
    const copies = routineCopies(rule({ repeat: 'monthly', startDate: '2026-12-15' }), [], '2026-12-01', '2027-02-28')
    expect(dates(copies)).toEqual(['2026-12-15', '2027-01-15', '2027-02-15'])
  })

  it('clamps a monthly rule on the 31st to the last day of shorter months', () => {
    const monthly = rule({ repeat: 'monthly', startDate: '2026-01-31' })
    expect(dates(routineCopies(monthly, [], '2026-02-01', '2026-02-28'))).toEqual(['2026-02-28'])
    expect(dates(routineCopies(monthly, [], '2026-04-01', '2026-04-30'))).toEqual(['2026-04-30'])
    expect(dates(routineCopies(monthly, [], '2028-02-01', '2028-02-29'))).toEqual(['2028-02-29'])
    expect(dates(routineCopies(monthly, [], '2026-03-01', '2026-03-31'))).toEqual(['2026-03-31'])
  })

  it('never falls before the start date or after the end date, and the end date counts', () => {
    const copies = routineCopies(rule({ startDate: '2026-12-03', endDate: '2026-12-05' }), [], '2026-12-01', '2026-12-10')
    expect(dates(copies)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05'])
  })

  it('skips the skip dates', () => {
    const copies = routineCopies(rule({ skip: ['2026-12-04'] }), [], '2026-12-03', '2026-12-05')
    expect(dates(copies)).toEqual(['2026-12-03', '2026-12-05'])
  })

  it('lets a stored copy replace the generated one', () => {
    const copies = routineCopies(rule(), [stored('2026-12-04')], '2026-12-03', '2026-12-05')
    expect(copies).toHaveLength(3)
    expect(copies.find((copy) => copy.ruleDate === '2026-12-04')?.done).toBe(true)
  })

  it('shows a moved copy on its new day and not on the old one', () => {
    const moved = stored('2026-12-04', { placement: { kind: 'day', date: '2026-12-08' } })
    expect(dates(routineCopies(rule(), [moved], '2026-12-03', '2026-12-05'))).toEqual(['2026-12-03', '2026-12-05'])
    expect(routineCopies(rule(), [moved], '2026-12-08', '2026-12-08').map((copy) => copy.id).sort()).toEqual([
      'r1:2026-12-04',
      'r1:2026-12-08',
    ])
  })

  it('lets a skip date win over a stored copy', () => {
    const copies = routineCopies(rule({ skip: ['2026-12-04'] }), [stored('2026-12-04')], '2026-12-03', '2026-12-05')
    expect(dates(copies)).toEqual(['2026-12-03', '2026-12-05'])
  })

  it('ignores stored copies of other rules and other item types', () => {
    const other: Item = { ...stored('2026-12-04'), id: 'x:2026-12-04', ruleId: 'x' }
    expect(routineCopies(rule(), [other], '2026-12-04', '2026-12-04')[0].done).toBe(false)
  })

  it('does not change its inputs', () => {
    const items = deepFreeze([stored('2026-12-04')])
    expect(() => routineCopies(deepFreeze(rule()), items, '2026-12-01', '2026-12-10')).not.toThrow()
  })
})

describe('isRoutineScheduled', () => {
  it('follows the same rules as the copies', () => {
    expect(isRoutineScheduled(rule({ skip: ['2026-12-04'] }), '2026-12-04')).toBe(false)
    expect(isRoutineScheduled(rule(), '2026-11-30')).toBe(false)
    expect(isRoutineScheduled(rule(), '2026-12-04')).toBe(true)
  })
})

describe('findRoutineCopy', () => {
  it('builds a copy from the rule', () => {
    expect(findRoutineCopy([rule()], [], 'r1:2026-12-04')).toMatchObject({ ruleDate: '2026-12-04', done: false })
  })

  it('prefers the stored copy', () => {
    expect(findRoutineCopy([rule()], [stored('2026-12-04')], 'r1:2026-12-04')?.done).toBe(true)
  })

  it('finds nothing for a date the rule does not schedule or a rule that does not exist', () => {
    expect(findRoutineCopy([rule({ skip: ['2026-12-04'] })], [], 'r1:2026-12-04')).toBeUndefined()
    expect(findRoutineCopy([rule()], [], 'nope:2026-12-04')).toBeUndefined()
  })
})
