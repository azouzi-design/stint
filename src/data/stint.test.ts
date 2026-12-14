import { describe, expect, it } from 'vitest'
import { focusedMinutes, liveEndMin } from './stint'
import { clock } from './test-helpers'
import type { StintItem } from './types'

const NOW = new Date('2026-12-13T10:00:00.000Z')
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString()

describe('focusedMinutes', () => {
  it('counts the time since the start', () => {
    expect(focusedMinutes(clock(minutesAgo(25)), NOW)).toBe(25)
  })

  it('rounds down', () => {
    expect(focusedMinutes(clock(new Date(NOW.getTime() - 25.9 * 60_000).toISOString()), NOW)).toBe(25)
  })

  it('takes off the paused total', () => {
    expect(focusedMinutes(clock(minutesAgo(25), { pausedMs: 3 * 60_000 }), NOW)).toBe(22)
  })

  it('stops counting while paused, however late it is now', () => {
    const paused = clock(minutesAgo(25), { pausedAt: minutesAgo(5), pausedMs: 3 * 60_000 })
    expect(focusedMinutes(paused, NOW)).toBe(17)
    expect(focusedMinutes(paused, new Date(NOW.getTime() + 60 * 60_000))).toBe(17)
  })

  it('never goes below 0', () => {
    expect(focusedMinutes(clock(minutesAgo(1), { pausedMs: 10 * 60_000 }), NOW)).toBe(0)
    expect(focusedMinutes(clock(minutesAgo(-5)), NOW)).toBe(0)
    expect(focusedMinutes(clock('not a date'), NOW)).toBe(0)
  })
})

function stint(overrides: Partial<StintItem>): StintItem {
  return {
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
    ...overrides,
  }
}

describe('liveEndMin', () => {
  it('draws a running block to the current minute', () => {
    expect(liveEndMin(stint({}), null, new Date(2026, 11, 13, 10, 25))).toBe(625)
  })

  it('draws a paused block to the current minute too', () => {
    expect(liveEndMin(stint({ status: 'paused' }), clock('x'), new Date(2026, 11, 13, 10, 40))).toBe(640)
  })

  it('caps at the end of the day', () => {
    expect(liveEndMin(stint({ startMin: 1439 }), null, new Date(2026, 11, 13, 23, 59))).toBe(1440)
  })

  it('keeps the block at least one minute long', () => {
    expect(liveEndMin(stint({ startMin: 0 }), null, new Date(2026, 11, 13, 0, 0))).toBe(1)
  })

  it('uses the end of a finished Stint', () => {
    expect(liveEndMin(stint({ status: 'finished', endMin: 650, focusedMin: 40 }), null, NOW)).toBe(650)
  })
})
