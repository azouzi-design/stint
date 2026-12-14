import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadFixture } from '@/data/actions'
import { useSessionStore } from '@/data/session-store'
import { buildFixtures } from '@/data/fixtures/build-fixtures'
import { startMidnightTimer } from './midnight'

const HOUR = 3_600_000

describe('startMidnightTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    const evening = new Date(2026, 11, 13, 23, 59, 30)
    vi.setSystemTime(evening)
    loadFixture(buildFixtures(evening), evening)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('leaves today alone until midnight has passed', () => {
    const stop = startMidnightTimer()
    vi.advanceTimersByTime(29_000)
    expect(useSessionStore.getState().today).toBe('2026-12-13')
    stop()
  })

  it('moves today to the next day just after midnight', () => {
    const stop = startMidnightTimer()
    vi.advanceTimersByTime(31_000)
    expect(useSessionStore.getState().today).toBe('2026-12-14')
    stop()
  })

  it('keeps going: a second midnight moves today again', () => {
    const stop = startMidnightTimer()
    vi.advanceTimersByTime(31_000)
    vi.advanceTimersByTime(24 * HOUR)
    expect(useSessionStore.getState().today).toBe('2026-12-15')
    stop()
  })

  it('stops when asked, so a closed app never changes today', () => {
    const stop = startMidnightTimer()
    stop()
    vi.advanceTimersByTime(48 * HOUR)
    expect(useSessionStore.getState().today).toBe('2026-12-13')
  })
})
