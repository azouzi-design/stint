import { describe, expect, it } from 'vitest'
import { cardHeightOf, cardSlots, fitDay } from './capacity'
import { toDesignPx } from './geometry'

describe('cardSlots (AC-4)', () => {
  it('fits two rows in the minimum card and never fewer', () => {
    expect(cardSlots(86)).toBe(2)
    expect(cardSlots(10)).toBe(2)
  })
  it('counts 22 px per row after the 44 px of header and bottom, with the last gap given back', () => {
    expect(cardSlots(126.7)).toBe(3)
    expect(cardSlots(153.6)).toBe(5)
    expect(cardSlots(44 + 22 * 5 - 2)).toBe(5)
    expect(cardSlots(44 + 22 * 5 - 2 - 0.1)).toBe(4)
  })
})

describe('cardHeightOf (AC-1)', () => {
  it('shares the area between the rows after the gaps', () => {
    expect(cardHeightOf(800, 5)).toBe(153.6)
  })
  it('keeps the minimum when the area is short', () => {
    expect(cardHeightOf(300, 6)).toBe(86)
  })
})

describe('fitDay (AC-4)', () => {
  it('shows every item when the count equals the slots', () => {
    expect(fitDay(5, 5)).toEqual({ shown: 5, more: 0 })
  })
  it('turns the last slot into +N when there is one more', () => {
    expect(fitDay(6, 5)).toEqual({ shown: 4, more: 2 })
  })
  it('shows 4 rows and +5 for nine items in 5 slots', () => {
    expect(fitDay(9, 5)).toEqual({ shown: 4, more: 5 })
  })
  it('works at the minimum of 2 slots', () => {
    expect(fitDay(2, 2)).toEqual({ shown: 2, more: 0 })
    expect(fitDay(3, 2)).toEqual({ shown: 1, more: 2 })
  })
  it('handles an empty day', () => {
    expect(fitDay(0, 2)).toEqual({ shown: 0, more: 0 })
  })
  it('never lets shown plus the +N row pass the slots', () => {
    for (let slots = 2; slots <= 8; slots++)
      for (let count = 0; count <= 20; count++) {
        const { shown, more } = fitDay(count, slots)
        expect(shown + more).toBe(count)
        expect(more === 0 || more >= 2).toBe(true)
        expect(shown + (more > 0 ? 1 : 0)).toBeLessThanOrEqual(slots)
      }
  })
})

describe('toDesignPx', () => {
  it('is the same at the 14 px root and scales at another root size', () => {
    expect(toDesignPx(140, 14)).toBe(140)
    expect(toDesignPx(160, 16)).toBe(140)
    expect(toDesignPx(70, 7)).toBe(140)
  })
})
