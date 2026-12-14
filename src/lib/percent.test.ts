import { describe, expect, it } from 'vitest'
import { toPercent } from './percent'

describe('toPercent', () => {
  it('rounds to a whole percent', () => {
    expect(toPercent(12.4)).toBe(12)
    expect(toPercent(12.5)).toBe(13)
  })

  it('clamps below 0 and above 100', () => {
    expect(toPercent(-5)).toBe(0)
    expect(toPercent(140)).toBe(100)
  })

  it('treats NaN and infinity as 0', () => {
    expect(toPercent(Number.NaN)).toBe(0)
    expect(toPercent(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('keeps the bounds themselves', () => {
    expect(toPercent(0)).toBe(0)
    expect(toPercent(100)).toBe(100)
  })

  it('treats negative infinity as 0', () => {
    expect(toPercent(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})
