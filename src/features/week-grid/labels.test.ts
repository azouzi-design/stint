import { describe, expect, it } from 'vitest'
import { dayFullLabel, dayHeaderLabel, HOUR_LABELS, nowLabelHides } from './labels'
import { initialScrollTop } from './scroll'

describe('labels', () => {
  it('writes the header and the full date', () => {
    expect(dayHeaderLabel('2026-12-14')).toBe('Mon 14')
    expect(dayFullLabel('2026-12-14')).toBe('Monday 14 December')
  })
  it('has 24 hour labels', () => {
    expect(HOUR_LABELS).toHaveLength(24)
    expect(HOUR_LABELS[0]).toBe('00:00')
    expect(HOUR_LABELS[23]).toBe('23:00')
  })
  it('hides an hour label within 16 px of now', () => {
    expect(nowLabelHides(12, 12 * 60 + 10)).toBe(true) // 14.7 px
    expect(nowLabelHides(12, 12 * 60 + 11)).toBe(false) // 16.1 px
    expect(nowLabelHides(13, 12 * 60 + 50)).toBe(true)
  })
})

describe('initialScrollTop', () => {
  it('puts now a third of the way down the visible hours', () => {
    expect(initialScrollTop(12 * 60, 800, 2128)).toBe(8 + 1056 - 752 / 3)
  })
  it('never goes above the top or past the end', () => {
    expect(initialScrollTop(0, 800, 2128)).toBe(0)
    expect(initialScrollTop(1439, 800, 2128)).toBe(2128 - 800)
  })
})
