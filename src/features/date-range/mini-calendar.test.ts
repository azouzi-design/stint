import { describe, expect, it } from 'vitest'
import {
  bandPlace,
  calendarWeeks,
  dayButtonLabel,
  formatMonthTitle,
  isCalendarKey,
  moveDay,
  shiftMonth,
} from './mini-calendar'

describe('calendarWeeks (AC-3)', () => {
  it('always gives six Monday to Sunday weeks starting with the week of the 1st', () => {
    const weeks = calendarWeeks('2026-12')
    expect(weeks).toHaveLength(6)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(weeks[0][0]).toBe('2026-11-30')
    expect(weeks[5][6]).toBe('2027-01-10')
  })
  it('starts on the 1st when the month begins on a Monday', () => {
    expect(calendarWeeks('2027-02')[0][0]).toBe('2027-02-01')
    expect(calendarWeeks('2027-02')[5][6]).toBe('2027-03-14')
  })
})

describe('shiftMonth (AC-4)', () => {
  it('moves across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })
  it('stops at January 1970 and December 2100', () => {
    expect(shiftMonth('1970-01', -1)).toBeUndefined()
    expect(shiftMonth('2100-12', 1)).toBeUndefined()
    expect(shiftMonth('1970-02', -1)).toBe('1970-01')
  })
})

describe('formatMonthTitle', () => {
  it('writes the month and year in full', () => {
    expect(formatMonthTitle('2026-12')).toBe('December 2026')
  })
})

describe('moveDay (AC-6)', () => {
  it('moves a day and a week, across months', () => {
    expect(moveDay('2026-12-31', 'ArrowRight')).toBe('2027-01-01')
    expect(moveDay('2026-12-01', 'ArrowLeft')).toBe('2026-11-30')
    expect(moveDay('2026-12-15', 'ArrowDown')).toBe('2026-12-22')
    expect(moveDay('2026-12-03', 'ArrowUp')).toBe('2026-11-26')
  })
  it('goes to Monday and Sunday, and stays put when already there', () => {
    expect(moveDay('2026-12-16', 'Home')).toBe('2026-12-14')
    expect(moveDay('2026-12-16', 'End')).toBe('2026-12-20')
    expect(moveDay('2026-12-14', 'Home')).toBeUndefined()
  })
  it('moves a month, clamping the day to the month end', () => {
    expect(moveDay('2027-01-31', 'PageDown')).toBe('2027-02-28')
    expect(moveDay('2026-12-15', 'PageUp')).toBe('2026-11-15')
  })
  it('stops at the 1970 and 2100 edges', () => {
    expect(moveDay('1970-01-01', 'ArrowLeft')).toBeUndefined()
    expect(moveDay('2100-12-31', 'ArrowDown')).toBeUndefined()
    expect(moveDay('1970-01-15', 'PageUp')).toBeUndefined()
  })
  it('knows which keys move', () => {
    expect(isCalendarKey('PageUp')).toBe(true)
    expect(isCalendarKey('Enter')).toBe(false)
  })
})

describe('bandPlace (AC-3)', () => {
  const week = { from: '2026-12-14', to: '2026-12-20' }
  const month = { from: '2026-12-01', to: '2026-12-31' }
  it('marks a week from its Monday to its Sunday', () => {
    expect(bandPlace('2026-12-14', week)).toEqual({ inside: true, start: true, end: false })
    expect(bandPlace('2026-12-17', week)).toEqual({ inside: true, start: false, end: false })
    expect(bandPlace('2026-12-20', week)).toEqual({ inside: true, start: false, end: true })
    expect(bandPlace('2026-12-21', week)).toEqual({ inside: false, start: false, end: false })
  })
  it('rounds a month band at each row and at the month edges', () => {
    expect(bandPlace('2026-12-01', month)).toEqual({ inside: true, start: true, end: false })
    expect(bandPlace('2026-12-06', month)).toEqual({ inside: true, start: false, end: true })
    expect(bandPlace('2026-12-07', month)).toEqual({ inside: true, start: true, end: false })
    expect(bandPlace('2026-12-31', month)).toEqual({ inside: true, start: false, end: true })
    expect(bandPlace('2026-11-30', month).inside).toBe(false)
  })
})

describe('dayButtonLabel (AC-8)', () => {
  it('names the full date and says when it is today', () => {
    expect(dayButtonLabel('2026-12-14', '2026-12-15')).toBe('Monday 14 December 2026')
    expect(dayButtonLabel('2026-12-15', '2026-12-15')).toBe('Tuesday 15 December 2026, today')
  })
})
