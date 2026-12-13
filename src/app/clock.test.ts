import { describe, expect, it } from 'vitest'
import { msUntilNextMinute } from './clock-context'

describe('msUntilNextMinute', () => {
  it('counts to the next minute boundary', () => {
    expect(msUntilNextMinute(0)).toBe(60_000)
    expect(msUntilNextMinute(45_000)).toBe(15_000)
    expect(msUntilNextMinute(119_999)).toBe(1)
  })
})
