import { describe, expect, it } from 'vitest'
import { addDaysToKey, eachDateKey, mondayOf, monthKeyOf, toDateKey } from '@/lib/dates'
import { selectItemsInRange } from '../selectors'
import { deepFreeze } from '../test-helpers'
import { checkFixture } from './check-fixture'
import * as scenarios from './scenarios'

const NOW = new Date(2026, 11, 16, 10, 30)
const TODAY = toDateKey(NOW)
const all = Object.entries(scenarios)
const dayMap = (fixture: ReturnType<scenarios.Scenario>, from: string, to: string) =>
  selectItemsInRange({ items: fixture.items, rules: fixture.rules }, from, to, TODAY)

describe('scenarios', () => {
  it('exports the named scenarios', () => {
    expect(Object.keys(scenarios).sort()).toEqual(
      [
        'almostUpStint',
        'busyDay',
        'compactItems',
        'emptyWeek',
        'firstMinuteStint',
        'fullMonth',
        'noProjects',
        'noStint',
        'noTimecapStint',
        'notesArchive',
        'overlapDay',
        'pausedStint',
        'runningStint',
        'stintDetails',
        'timeUpStint',
      ].sort(),
    )
  })

  it.each(all)('%s passes checkFixture, for a fixed date and for edge dates', (_name, scenario) => {
    for (const now of [NOW, new Date(2026, 0, 1), new Date(2026, 11, 31, 23, 59), new Date(2028, 1, 29), new Date(2026, 2, 29, 2, 30)]) {
      expect(checkFixture(scenario(now))).toEqual([])
    }
  })

  it.each(all)('%s gives the same result twice', (_name, scenario) => {
    expect(scenario(NOW)).toEqual(scenario(NOW))
  })

  it('checkFixture rejects a stored id with a colon, which would read as a repeat copy', () => {
    const fixture = scenarios.busyDay(NOW)
    const [first, ...rest] = fixture.items.filter((item) => item.type === 'event')
    const problems = checkFixture({ ...fixture, items: [...fixture.items, { ...first, id: `${rest[0].id}:x` }] })
    expect(problems.some((problem) => problem.includes("holds no ':'"))).toBe(true)
  })

  it('emptyWeek has nothing on any day of the week', () => {
    const monday = mondayOf(TODAY)
    const week = eachDateKey(monday, addDaysToKey(monday, 6))
    const days = dayMap(scenarios.emptyWeek(NOW), monday, addDaysToKey(monday, 6))
    expect([...days].filter(([, items]) => items.length > 0)).toEqual([])
    expect(scenarios.emptyWeek(NOW).emptyDays).toEqual(week)
  })

  it('busyDay puts 9 or more extra items on today', () => {
    expect(dayMap(scenarios.busyDay(NOW), TODAY, TODAY).get(TODAY)?.length).toBeGreaterThanOrEqual(10)
  })

  it('overlapDay puts overlapping blocks on today', () => {
    const items = dayMap(scenarios.overlapDay(NOW), TODAY, TODAY).get(TODAY) ?? []
    expect(items.filter((item) => item.type === 'event' || item.type === 'stint').length).toBeGreaterThanOrEqual(4)
  })

  it('fullMonth gives every day of the month five or more items', () => {
    const month = monthKeyOf(TODAY)
    const days = dayMap(scenarios.fullMonth(NOW), `${month}-01`, `${month}-31`)
    expect([...days].filter(([date, items]) => monthKeyOf(date) === month && items.length < 5)).toEqual([])
  })

  it('runningStint and pausedStint hold the same Stint in two states', () => {
    expect(scenarios.runningStint(NOW).items.find((i) => i.type === 'stint' && i.status === 'running')).toBeDefined()
    expect(scenarios.pausedStint(NOW).items.find((i) => i.type === 'stint' && i.status === 'paused')).toBeDefined()
    expect(scenarios.pausedStint(NOW).clock?.pausedAt).not.toBeNull()
  })

  it('noProjects has no projects and no item with a project', () => {
    const fixture = scenarios.noProjects(NOW)
    expect(fixture.projects).toEqual([])
    expect(fixture.items.every((item) => item.projectId === null)).toBe(true)
    expect(fixture.rules.every((rule) => rule.projectId === null)).toBe(true)
  })

  it('does not depend on a mutable input', () => {
    const frozen = deepFreeze(scenarios.runningStint(NOW))
    expect(() => checkFixture(frozen)).not.toThrow()
  })
})
