import { describe, expect, it } from 'vitest'
import { formatRangeLabel, isSupportedDate, stepDate, visibleRange } from './range'

describe('visibleRange', () => {
  it('runs Monday to Sunday for a week (covers: AC-2)', () => {
    expect(visibleRange('week', '2026-12-16')).toEqual({ from: '2026-12-14', to: '2026-12-20' })
    expect(visibleRange('week', '2026-12-20')).toEqual({ from: '2026-12-14', to: '2026-12-20' })
    expect(visibleRange('week', '2026-12-14')).toEqual({ from: '2026-12-14', to: '2026-12-20' })
  })
  it('runs first to last day for a month', () => {
    expect(visibleRange('month', '2026-02-10')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
  })
})

describe('formatRangeLabel', () => {
  it('week in one month (covers: AC-2)', () => {
    expect(formatRangeLabel('week', '2026-12-16')).toBe('14-20 Dec 2026')
  })
  it('week across months (covers: AC-2)', () => {
    expect(formatRangeLabel('week', '2026-12-02')).toBe('30 Nov-6 Dec 2026')
  })
  it('week across years (covers: AC-2)', () => {
    expect(formatRangeLabel('week', '2026-12-30')).toBe('28 Dec 2026-3 Jan 2027')
  })
  it('month view (covers: AC-2)', () => {
    expect(formatRangeLabel('month', '2026-12-16')).toBe('December 2026')
  })
})

describe('stepDate', () => {
  it('moves a week in week view (covers: AC-6)', () => {
    expect(stepDate('week', '2026-12-16', 1)).toBe('2026-12-23')
    expect(stepDate('week', '2026-12-16', -1)).toBe('2026-12-09')
  })
  it('moves a month and clamps the day (covers: AC-6)', () => {
    expect(stepDate('month', '2026-01-31', 1)).toBe('2026-02-28')
    expect(stepDate('month', '2026-02-28', -1)).toBe('2026-01-28')
  })
  it('crosses a year edge', () => {
    expect(stepDate('week', '2026-12-30', 1)).toBe('2027-01-06')
  })
  it('stops at 1970 and 2100', () => {
    expect(stepDate('week', '1970-01-03', -1)).toBe('1970-01-03')
    expect(stepDate('month', '2100-12-15', 1)).toBe('2100-12-15')
    expect(stepDate('month', '2100-11-15', 1)).toBe('2100-12-15')
  })
})

describe('isSupportedDate', () => {
  it('accepts 1970 to 2100 only (covers: AC-7)', () => {
    expect(isSupportedDate('1969-12-31')).toBe(false)
    expect(isSupportedDate('1970-01-01')).toBe(true)
    expect(isSupportedDate('2100-12-31')).toBe(true)
    expect(isSupportedDate('2101-01-01')).toBe(false)
  })
})
