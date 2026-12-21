import { beforeEach, describe, expect, it } from 'vitest'
import {
  addStintTask,
  extendStint,
  finishTimeUp,
  loadFixture,
  pauseStint,
  resumeStint,
  startStint,
  stopStint,
} from './actions'
import { useDataStore } from './data-store'
import { checkFixture } from './fixtures/check-fixture'
import { buildFixtures } from './fixtures/build-fixtures'
import { useSessionStore } from './session-store'
import {
  buildLiveStint,
  extendClock,
  finishStint,
  focusedMinutes,
  liveEndMin,
  pauseClock,
  resumeClock,
  stintPhase,
  stintTime,
  timeUpInstant,
} from './stint'
import { clock, deepFreeze } from './test-helpers'

const START = new Date(2026, 11, 16, 10, 5, 40)
const after = (minutes: number, from: Date = START) => new Date(from.getTime() + minutes * 60_000)
const running = (overrides: Parameters<typeof clock>[1] = {}) => deepFreeze(clock(START.toISOString(), overrides))
const liveItem = (startMin = 605, date = '2026-12-16') =>
  deepFreeze(buildLiveStint(date, startMin, START, { plannedMin: 50, title: 'x' }, 's1', 1).item)

describe('phase and time (AC-7, AC-12)', () => {
  it('counts down to time up and caps focused time there', () => {
    expect(stintTime(running(), after(2))).toEqual({ mode: 'left', ms: 48 * 60_000 })
    expect(stintPhase(running(), new Date(after(50).getTime() - 1))).toBe('running')
    expect(stintPhase(running(), after(50))).toBe('timeUp')
    expect(timeUpInstant(running())).toBe(after(50).getTime())
    expect(focusedMinutes(running(), after(90))).toBe(50)
    expect(stintTime(running(), after(90))).toEqual({ mode: 'left', ms: 0 })
  })
  it('counts up with no timecap and never reaches time up', () => {
    const open = running({ plannedMin: null })
    expect(stintTime(open, after(75))).toEqual({ mode: 'focused', ms: 75 * 60_000 })
    expect(stintPhase(open, after(5000))).toBe('running')
    expect(timeUpInstant(open)).toBeUndefined()
  })
  it('holds still while paused', () => {
    const paused = pauseClock(running(), after(10))
    expect(stintPhase(paused, after(500))).toBe('paused')
    expect(focusedMinutes(paused, after(500))).toBe(10)
    expect(timeUpInstant(paused)).toBeUndefined()
  })
})

describe('clock changes (AC-8, AC-16)', () => {
  it('pause and resume add the pause to the paused time, and refuse the wrong state', () => {
    const paused = pauseClock(running(), after(10))
    expect(pauseClock(paused, after(11))).toBe(paused)
    const resumed = resumeClock(paused, after(15))
    expect(resumed).toMatchObject({ pausedAt: null, pausedMs: 5 * 60_000 })
    expect(resumeClock(resumed, after(16))).toBe(resumed)
    expect(pauseClock(running(), after(51))).toEqual(running())
  })
  it('extends only in time up and does not count the wait', () => {
    const current = running()
    expect(extendClock(current, 20, after(49))).toBe(current)
    const extended = extendClock(current, 20, after(58))
    expect(extended).toMatchObject({ plannedMin: 70, pausedMs: 8 * 60_000 })
    expect(focusedMinutes(extended, after(58))).toBe(50)
  })
})

describe('liveEndMin (AC-12)', () => {
  it('grows with the current minute again after an extend, the wait included (AC-16)', () => {
    const extended = extendClock(running(), 20, after(58))
    expect(liveEndMin(liveItem(), extended, after(65))).toBe(670)
  })
  it('stops growing at the minute time ran out', () => {
    expect(liveEndMin(liveItem(), running(), after(80))).toBe(655)
  })
  it('draws to 1440 once the day changed, in every live phase', () => {
    const nextDay = new Date(2026, 11, 17, 0, 5)
    for (const current of [running(), running({ plannedMin: null }), pauseClock(running(), after(1))]) {
      expect(liveEndMin(liveItem(), current, nextDay)).toBe(1440)
    }
  })
})

describe('finishStint (AC-9, AC-10, AC-17)', () => {
  const late = new Date(2026, 11, 16, 23, 30)
  const nextDay = new Date(2026, 11, 17, 8, 0)

  it('ends at 1440 when time ran out on a later day', () => {
    const current = clock(late.toISOString(), { plannedMin: 50 })
    expect(finishStint(liveItem(1410), current, nextDay, false, 'timeUp')).toMatchObject({
      item: { endMin: 1440, focusedMin: 30 },
    })
  })
  it('ends at 1440 when extended past midnight and then finished', () => {
    const current = clock(late.toISOString(), { plannedMin: 20 })
    const extended = extendClock(current, 30, new Date(2026, 11, 16, 23, 55))
    expect(finishStint(liveItem(1410), extended, nextDay, false, 'timeUp')).toMatchObject({
      item: { endMin: 1440, focusedMin: 30 },
    })
  })
  it('ends at the stop minute with whole focused minutes', () => {
    expect(finishStint(liveItem(), running(), after(12.9), false, 'stop')).toMatchObject({
      kind: 'save',
      item: { status: 'finished', endMin: 618, focusedMin: 12 },
    })
  })
  it('keeps the wall time span of a long pause', () => {
    const paused = pauseClock(running(), after(10))
    expect(finishStint(liveItem(), paused, after(130), false, 'stop')).toMatchObject({ item: { endMin: 735, focusedMin: 10 } })
  })
  it('discards under a minute only when nothing was typed', () => {
    expect(finishStint(liveItem(), running(), after(0.5), false, 'stop')).toEqual({ kind: 'discard' })
    expect(finishStint(liveItem(), running(), after(0.1), true, 'stop')).toMatchObject({
      item: { endMin: 606, focusedMin: 0 },
    })
  })
  it('ends at 1440 on the start day after midnight, with focused time capped to fit', () => {
    const late = new Date(2026, 11, 16, 23, 50)
    const current = clock(late.toISOString(), { plannedMin: null })
    const result = finishStint(liveItem(1430), current, new Date(2026, 11, 17, 0, 10), false, 'stop')
    expect(result).toMatchObject({ item: { endMin: 1440, focusedMin: 10 } })
  })
  it('ends at the moment time ran out in time up', () => {
    expect(finishStint(liveItem(), running(), after(200), false, 'timeUp')).toMatchObject({
      item: { endMin: 655, focusedMin: 50 },
    })
  })
})

describe('Stint actions (AC-4, AC-11, AC-21)', () => {
  const NOW = new Date(2026, 11, 16, 10, 30)
  const items = () => useDataStore.getState().items
  const current = () => useSessionStore.getState().clock
  const stintOf = (id: string) => items().find((item) => item.id === id)
  const problems = () => {
    const { projects, rules, emptyDays } = useDataStore.getState()
    return checkFixture({ projects, rules, emptyDays, items: items(), clock: current() })
  }
  beforeEach(() => loadFixture(deepFreeze(buildFixtures(NOW, { stint: 'none' })), NOW))

  it('starts one Stint and refuses a second', () => {
    const before = items()
    const id = startStint({ plannedMin: 25, title: 'a'.repeat(90) }, NOW) ?? ''
    expect(items().slice(0, -1)).toEqual(before)
    expect(stintOf(id)).toMatchObject({ status: 'running', startMin: 630, endMin: null, title: 'a'.repeat(80) })
    const after = items()
    expect(startStint({ plannedMin: null, title: null }, NOW)).toBeUndefined()
    expect(items()).toBe(after)
    expect(problems()).toEqual([])
  })

  it('discards with its popup content gone and the clock cleared', () => {
    const id = startStint({ plannedMin: null, title: null }, NOW) ?? ''
    expect(stopStint(new Date(NOW.getTime() + 20_000))).toBe('discarded')
    expect(stintOf(id)).toBeUndefined()
    expect(current()).toBeNull()
    expect(stopStint(NOW)).toBeUndefined()
  })

  it('keeps a young Stint that holds a task', () => {
    const id = startStint({ plannedMin: null, title: null }, NOW) ?? ''
    addStintTask(id, 'one')
    expect(stopStint(new Date(NOW.getTime() + 20_000))).toBe('saved')
    expect(stintOf(id)).toMatchObject({ status: 'finished', focusedMin: 0, endMin: 631 })
    expect(problems()).toEqual([])
  })

  it('acts as Done when stopped in time up (AC-17)', () => {
    const id = startStint({ plannedMin: 25, title: null }, NOW) ?? ''
    expect(stopStint(after(90, NOW))).toBe('saved')
    expect(stintOf(id)).toMatchObject({ status: 'finished', endMin: 655, focusedMin: 25 })
    expect(current()).toBeNull()
  })

  it('stays valid through pause, resume, time up, extend and finish', () => {
    const at = (minutes: number) => after(minutes, NOW)
    const id = startStint({ plannedMin: 25, title: null }, NOW) ?? ''
    const steps = [
      () => pauseStint(at(5)),
      () => resumeStint(at(7)),
      () => extendStint(10, at(8)),
      () => finishTimeUp(at(8)),
      () => pauseStint(at(30)),
      () => extendStint(20, at(35)),
      () => finishTimeUp(at(60)),
    ]
    for (const step of steps) {
      step()
      expect(problems()).toEqual([])
    }
    expect(stintOf(id)).toMatchObject({ status: 'finished', focusedMin: 45 })
    expect(current()).toBeNull()
  })
})
