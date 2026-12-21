import { describe, expect, it } from 'vitest'
import {
  addDaysToKey,
  dayFullLabel,
  daysInMonthOf,
  eachDateKey,
  formatMinutes,
  isDateKey,
  minutesOfDay,
  mondayOf,
  monthGridWeeks,
  msUntilMidnight,
  parseDateKey,
  toDateKey,
  weekdayOf, formatLength
} from './dates'

describe('date keys', () => {
  it('runs in the Paris time zone, so the clock change tests mean something', () => {
    expect(new Date(2026, 2, 29, 12).getTimezoneOffset()).toBe(-120)
    expect(new Date(2026, 0, 15, 12).getTimezoneOffset()).toBe(-60)
  })

  it('round trips a date', () => {
    expect(toDateKey(parseDateKey('2028-02-29'))).toBe('2028-02-29')
  })

  it('accepts only real dates', () => {
    expect(isDateKey('2026-12-13')).toBe(true)
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('2026-2-3')).toBe(false)
    expect(isDateKey('tomorrow')).toBe(false)
  })

  it('moves by calendar days across a clock change', () => {
    expect(addDaysToKey('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDaysToKey('2026-03-29', 1)).toBe('2026-03-30')
    expect(addDaysToKey('2026-10-25', 1)).toBe('2026-10-26')
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('lists a range, both ends included, and nothing when reversed', () => {
    expect(eachDateKey('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02'])
    expect(eachDateKey('2026-03-02', '2026-02-27')).toEqual([])
    expect(eachDateKey('2026-03-28', '2026-03-30')).toHaveLength(3)
  })

  it('finds the Monday of a week, for a Sunday too', () => {
    expect(mondayOf('2026-12-13')).toBe('2026-12-07')
    expect(mondayOf('2026-12-14')).toBe('2026-12-14')
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
  })

  it('knows weekdays and month lengths', () => {
    expect(weekdayOf('2026-12-13')).toBe(0)
    expect(daysInMonthOf('2028-02-10')).toBe(29)
    expect(daysInMonthOf('2026-02-10')).toBe(28)
  })
})

describe('minutes', () => {
  it('reads minutes since midnight', () => {
    expect(minutesOfDay(new Date(2026, 11, 13, 9, 30))).toBe(570)
  })

  it('writes 24 hour times', () => {
    expect(formatMinutes(0)).toBe('00:00')
    expect(formatMinutes(570)).toBe('09:30')
    expect(formatMinutes(1440)).toBe('24:00')
    expect(formatMinutes(5000)).toBe('24:00')
  })
})

describe('msUntilMidnight', () => {
  it('counts to the next local midnight', () => {
    expect(msUntilMidnight(new Date(2026, 11, 13, 23, 0))).toBe(60 * 60_000)
  })

  it('follows a 23 hour day', () => {
    // Midnight to midnight on 2026-03-29 is 23 hours in Paris.
    expect(msUntilMidnight(new Date(2026, 2, 29, 0, 0))).toBe(23 * 60 * 60_000)
  })
})

describe('dayFullLabel', () => {
  it('writes the weekday, day and month', () => {
    expect(dayFullLabel('2026-12-14')).toBe('Monday 14 December')
  })
})

describe('monthGridWeeks', () => {
  it('covers December 2026 in 5 weeks, from Monday 30 November to Sunday 3 January', () => {
    const weeks = monthGridWeeks('2026-12-01')
    expect(weeks).toHaveLength(5)
    expect(weeks[0][0]).toBe('2026-11-30')
    expect(weeks[4][6]).toBe('2027-01-03')
    expect(weeks.every((week) => week.length === 7)).toBe(true)
  })
  it('needs 4 weeks for a February that starts on a Monday', () => {
    const weeks = monthGridWeeks('2027-02-01')
    expect(weeks).toHaveLength(4)
    expect(weeks[0][0]).toBe('2027-02-01')
    expect(weeks[3][6]).toBe('2027-02-28')
  })
  it('needs 6 weeks for August 2026', () => {
    const weeks = monthGridWeeks('2026-08-01')
    expect(weeks).toHaveLength(6)
    expect(weeks[0][0]).toBe('2026-07-27')
    expect(weeks[5][6]).toBe('2026-09-06')
  })
  it('crosses a year edge', () => {
    const weeks = monthGridWeeks('2027-01-01')
    expect(weeks[0][0]).toBe('2026-12-28')
    expect(weeks[0][4]).toBe('2027-01-01')
  })
})

describe('formatLength', () => {
  it.each([
    [15, '15m'],
    [45, '45m'],
    [60, '1h'],
    [90, '1.5h'],
    [120, '2h'],
    [70, '1h10m'],
  ])('writes %i minutes as %s', (minutes, label) => {
    expect(formatLength(minutes)).toBe(label)
  })
})
