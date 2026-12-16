import { describe, expect, it } from 'vitest'
import {
  findRoutineCopy,
  isRoutineScheduled,
  removeRoutineDay,
  routineCopies,
  splitRoutineRule,
  stopRoutineAfter,
  storeRoutineCopy,
} from './routines'
import { deepFreeze, rule } from './test-helpers'
import type { Item, RoutineItem, RoutineRule } from './types'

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
    startMin: 0,
    remind: false,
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

describe('the anchor date', () => {
  it('sets the day of the month while startDate stays the first allowed date', () => {
    const clamped = rule({ repeat: 'monthly', startDate: '2026-11-30', anchorDate: '2026-10-31' })
    expect(dates(routineCopies(clamped, [], '2026-10-01', '2027-01-31'))).toEqual(['2026-11-30', '2026-12-31', '2027-01-31'])
  })
})

describe('storeRoutineCopy', () => {
  const copy = stored('2026-12-04', { done: false })

  it('adds a generated copy with the patch', () => {
    expect(storeRoutineCopy(deepFreeze([]), copy, { done: true })).toEqual([{ ...copy, done: true }])
  })

  it('replaces the stored copy and returns the same array when nothing changes', () => {
    const items = deepFreeze([copy])
    expect(storeRoutineCopy(items, copy, { done: true })).toEqual([{ ...copy, done: true }])
    expect(storeRoutineCopy(items, copy, { done: false })).toBe(items)
  })
})

describe('splitRoutineRule', () => {
  const weekly = rule({ repeat: 'weekly', startDate: '2026-12-02', skip: ['2026-12-09', '2026-12-23'] })
  const copyOn = (of: RoutineRule, date: string) => findRoutineCopy([of], [], `${of.id}:${date}`)!

  it('patches the rule in place from its first copy', () => {
    const rules = deepFreeze([weekly])
    const next = splitRoutineRule(rules, deepFreeze([]), copyOn(weekly, '2026-12-02'), { text: 'Run' })
    expect(next.rules).toEqual([{ ...weekly, text: 'Run' }])
  })

  it('splits from a later copy, keeping the id on the later part and skips on their own side', () => {
    const next = splitRoutineRule(deepFreeze([weekly]), deepFreeze([]), copyOn(weekly, '2026-12-16'), { text: 'Run' })
    expect(next.rules).toEqual([
      { ...weekly, id: 'r1~2026-12-02', endDate: '2026-12-15', skip: ['2026-12-09'] },
      { ...weekly, text: 'Run', startDate: '2026-12-16', skip: ['2026-12-23'], anchorDate: '2026-12-02' },
    ])
  })

  it('splits only once while more letters are typed', () => {
    const first = splitRoutineRule([weekly], [], copyOn(weekly, '2026-12-16'), { text: 'R' })
    const second = splitRoutineRule(first.rules, first.items, copyOn(first.rules[1], '2026-12-16'), { text: 'Ru' })
    expect(second.rules).toHaveLength(2)
    expect(second.rules[1].text).toBe('Ru')
  })

  it('re points earlier stored copies and patches later ones', () => {
    const items = deepFreeze([
      stored('2026-12-02', { repeat: 'weekly' }),
      stored('2026-12-30', { repeat: 'weekly' }),
    ])
    const next = splitRoutineRule([weekly], items, copyOn(weekly, '2026-12-16'), { text: 'Run', remind: true })
    expect(next.items).toEqual([
      { ...items[0], ruleId: 'r1~2026-12-02', id: 'r1~2026-12-02:2026-12-02' },
      { ...items[1], text: 'Run', remind: true },
    ])
  })

  it('restarts on a repeat change and drops later copies the new repeat skips', () => {
    const daily = rule()
    const items = deepFreeze([stored('2026-12-11'), stored('2026-12-17')])
    const next = splitRoutineRule([daily], items, copyOn(daily, '2026-12-10'), { repeat: 'weekly' })
    expect(next.rules[1]).toMatchObject({ id: 'r1', repeat: 'weekly', startDate: '2026-12-10', anchorDate: null })
    expect(next.items.map((item) => item.id)).toEqual(['r1:2026-12-17'])
  })

  it('keeps a monthly routine on the 31st when edited from a clamped day', () => {
    const monthly = rule({ repeat: 'monthly', startDate: '2026-10-31' })
    const next = splitRoutineRule([monthly], [], copyOn(monthly, '2026-11-30'), { text: 'Bills' })
    expect(dates(routineCopies(next.rules[1], next.items, '2026-12-01', '2026-12-31'))).toEqual(['2026-12-31'])
  })

  it('returns the same arrays when nothing changes', () => {
    const rules = [weekly]
    const items: readonly Item[] = []
    const next = splitRoutineRule(rules, items, copyOn(weekly, '2026-12-16'), { text: weekly.text })
    expect(next.rules).toBe(rules)
    expect(next.items).toBe(items)
  })
})

describe('stopRoutineAfter', () => {
  const copy = stored('2026-12-04')

  it('ends the rule on the copy date and drops later stored copies', () => {
    const next = stopRoutineAfter(deepFreeze([rule()]), deepFreeze([copy, stored('2026-12-08')]), copy)
    expect(next.rules[0].endDate).toBe('2026-12-04')
    expect(next.items).toEqual([copy])
  })

  it('does nothing when the rule already ends there', () => {
    const rules = [rule({ endDate: '2026-12-04' })]
    expect(stopRoutineAfter(rules, [], copy).rules).toBe(rules)
  })
})

describe('removeRoutineDay', () => {
  it('skips the date and drops its stored copy only', () => {
    const items = deepFreeze([stored('2026-12-04'), stored('2026-12-08')])
    const next = removeRoutineDay(deepFreeze([rule()]), items, items[0])
    expect(next.rules[0].skip).toEqual(['2026-12-04'])
    expect(next.items).toEqual([items[1]])
  })
})

describe('splitRoutineRule edges (spec 0012 AC-11)', () => {
  const copyOn = (of: RoutineRule, date: string) => findRoutineCopy([of], [], `${of.id}:${date}`)!
  const monthly = rule({ repeat: 'monthly', startDate: '2026-10-31' })

  it('keeps the original anchor through a second split', () => {
    const first = splitRoutineRule([monthly], [], copyOn(monthly, '2026-11-30'), { text: 'Bills' })
    const later = first.rules[1]
    const second = splitRoutineRule(first.rules, first.items, copyOn(later, '2026-12-31'), { remind: true })
    expect(second.rules.at(-1)).toMatchObject({ startDate: '2026-12-31', anchorDate: '2026-10-31', remind: true })
    expect(second.rules).toHaveLength(3)
  })

  it('restarts on the clamped day when the repeat changes from it', () => {
    const daily = splitRoutineRule([monthly], [], copyOn(monthly, '2026-11-30'), { repeat: 'daily' })
    const again = splitRoutineRule(daily.rules, daily.items, copyOn(daily.rules[1], '2026-11-30'), { repeat: 'monthly' })
    const later = again.rules.find((each) => each.id === 'r1')!
    expect(dates(routineCopies(later, [], '2026-12-01', '2026-12-31'))).toEqual(['2026-12-30'])
  })

  it('clears the anchor on a repeat change from the first copy', () => {
    const anchored = rule({ repeat: 'monthly', startDate: '2026-11-30', anchorDate: '2026-10-31' })
    const next = splitRoutineRule([anchored], [], copyOn(anchored, '2026-11-30'), { repeat: 'weekly' })
    expect(next.rules).toEqual([{ ...anchored, repeat: 'weekly', anchorDate: null }])
  })

  it('keeps a later copy checked through a text edit', () => {
    const items = deepFreeze([stored('2026-12-11')])
    const next = splitRoutineRule([rule()], items, copyOn(rule(), '2026-12-10'), { text: 'Run' })
    expect(next.items).toEqual([{ ...items[0], text: 'Run' }])
  })

  it('does nothing for a copy whose rule is gone', () => {
    const rules = [rule({ id: 'other' })]
    const copy = stored('2026-12-04')
    expect(splitRoutineRule(rules, [], copy, { text: 'x' }).rules).toBe(rules)
    expect(stopRoutineAfter(rules, [], copy).rules).toBe(rules)
    expect(removeRoutineDay(rules, [], copy).rules).toBe(rules)
  })

  it('removes a day once', () => {
    const rules = [rule({ skip: ['2026-12-04'] })]
    expect(removeRoutineDay(rules, [], stored('2026-12-04')).rules).toBe(rules)
  })
})
