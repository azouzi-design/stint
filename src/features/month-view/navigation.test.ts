import { describe, expect, it } from 'vitest'
import { isDayKey, nextDay } from './navigation'

const DEC = '2026-12'

describe('nextDay (AC-7)', () => {
  it('moves a day and a week', () => {
    expect(nextDay('2026-12-15', 'ArrowRight', DEC, false)).toBe('2026-12-16')
    expect(nextDay('2026-12-15', 'ArrowLeft', DEC, false)).toBe('2026-12-14')
    expect(nextDay('2026-12-15', 'ArrowDown', DEC, false)).toBe('2026-12-22')
    expect(nextDay('2026-12-15', 'ArrowUp', DEC, false)).toBe('2026-12-08')
  })
  it('goes to the Monday and Sunday of the focused week', () => {
    expect(nextDay('2026-12-16', 'Home', DEC, false)).toBe('2026-12-14')
    expect(nextDay('2026-12-16', 'End', DEC, false)).toBe('2026-12-20')
    expect(nextDay('2026-12-14', 'Home', DEC, false)).toBeUndefined()
  })
  it('crosses into the next month on a single press', () => {
    expect(nextDay('2026-12-31', 'ArrowRight', DEC, false)).toBe('2027-01-01')
    expect(nextDay('2026-12-01', 'ArrowLeft', DEC, false)).toBe('2026-11-30')
  })
  it('stops a held key at the month edge but not inside the month', () => {
    expect(nextDay('2026-12-31', 'ArrowRight', DEC, true)).toBeUndefined()
    expect(nextDay('2026-12-30', 'ArrowRight', DEC, true)).toBe('2026-12-31')
    expect(nextDay('2026-12-28', 'ArrowDown', DEC, true)).toBeUndefined()
  })
  it('keeps Home and End inside a held press only while they stay in the month', () => {
    expect(nextDay('2026-12-31', 'End', DEC, true)).toBeUndefined()
    expect(nextDay('2026-12-02', 'Home', DEC, true)).toBeUndefined()
  })
  it('steps a month with the day clamped to the month end', () => {
    expect(nextDay('2027-01-31', 'PageDown', '2027-01', false)).toBe('2027-02-28')
    expect(nextDay('2026-12-15', 'PageUp', DEC, false)).toBe('2026-11-15')
  })
  it('knows which keys it handles', () => {
    expect(isDayKey('PageDown')).toBe(true)
    expect(isDayKey('Enter')).toBe(false)
  })
})
