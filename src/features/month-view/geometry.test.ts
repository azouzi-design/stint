import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MONTH } from './geometry'

describe('month geometry', () => {
  it('matches the month tokens in src/index.css', () => {
    const css = readFileSync(path.resolve(import.meta.dirname, '../../index.css'), 'utf8')
    const px = (name: string) => {
      const match = new RegExp(`--month-${name}:\\s*calc\\((\\d+)rem / 14\\)`).exec(css)
      return match === null ? undefined : Number(match[1])
    }
    expect(px('gap')).toBe(MONTH.gap)
    expect(px('card-header')).toBe(MONTH.header)
    expect(px('card-min')).toBe(MONTH.cardMin)
  })
  it('keeps the minimum card at the header, two rows 2 apart and the bottom', () => {
    expect(MONTH.cardMin).toBe(MONTH.header + 2 * MONTH.row + MONTH.rowGap + MONTH.bottom)
  })
})
