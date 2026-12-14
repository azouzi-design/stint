import { describe, expect, it } from 'vitest'
import { dayCellLabel, moreLabel, moreText } from './labels'

describe('month labels (AC-9)', () => {
  it('names a day with today and the count', () => {
    expect(dayCellLabel('2026-12-15', true, 9)).toBe('Tuesday 15 December, today, 9 items')
    expect(dayCellLabel('2026-11-30', false, 1)).toBe('Monday 30 November, 1 item')
    expect(dayCellLabel('2026-12-19', false, 0)).toBe('Saturday 19 December, no items')
  })
  it('names the show all button', () => {
    expect(moreLabel('2026-12-15', 9)).toBe('Show all 9 items on Tuesday 15 December')
    expect(moreText(5)).toBe('+5 items')
  })
})
