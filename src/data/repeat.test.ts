import { describe, expect, it } from 'vitest'
import { isRepeatDay } from './repeat'

describe('isRepeatDay', () => {
  it('takes every day when daily', () => {
    expect(isRepeatDay('daily', '2026-12-16', '2027-01-03')).toBe(true)
  })

  it('takes the same weekday when weekly, across a clock change', () => {
    expect(isRepeatDay('weekly', '2027-03-24', '2027-03-31')).toBe(true)
    expect(isRepeatDay('weekly', '2027-03-24', '2027-04-01')).toBe(false)
  })

  it('clamps a monthly 31st to the last day of shorter months', () => {
    expect(isRepeatDay('monthly', '2026-03-31', '2026-04-30')).toBe(true)
    expect(isRepeatDay('monthly', '2026-03-31', '2026-05-30')).toBe(false)
    expect(isRepeatDay('monthly', '2026-03-31', '2026-05-31')).toBe(true)
  })

  it('clamps 29 February to 28 in a plain year', () => {
    expect(isRepeatDay('monthly', '2028-02-29', '2029-02-28')).toBe(true)
    expect(isRepeatDay('monthly', '2028-02-29', '2029-03-29')).toBe(true)
  })
})
