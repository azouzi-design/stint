import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { DAY_HEIGHT, GRID, minuteToY, rem, snapDown, yToMinute, showsBlockChips } from './time-grid'

describe('time grid geometry', () => {
  it('puts an hour at 88 px', () => {
    expect(minuteToY(0)).toBe(0)
    expect(minuteToY(60)).toBe(88)
    expect(minuteToY(90)).toBe(132)
    expect(DAY_HEIGHT).toBe(2112)
  })

  it('turns a pixel back into the minute under it, inside the day', () => {
    expect(yToMinute(88)).toBe(60)
    expect(yToMinute(131)).toBe(89)
    expect(yToMinute(-5)).toBe(0)
    expect(yToMinute(99999)).toBe(1439)
  })

  it('rounds a minute down to the step', () => {
    expect(snapDown(59, 15)).toBe(45)
    expect(snapDown(60, 15)).toBe(60)
    expect(snapDown(0, 15)).toBe(0)
  })

  it('writes design pixels as rem at the 14 px root', () => {
    expect(rem(14)).toBe('1rem')
    expect(rem(7)).toBe('0.5rem')
  })

  it('matches the grid tokens in src/index.css', () => {
    const css = readFileSync(path.resolve(import.meta.dirname, '../index.css'), 'utf8')
    const px = (name: string) => {
      const match = new RegExp(`--grid-${name}:\\s*calc\\((\\d+)rem / 14\\)`).exec(css)
      return match === null ? undefined : Number(match[1])
    }
    expect(px('hour')).toBe(GRID.hour)
    expect(px('gutter')).toBe(GRID.gutter)
    expect(px('header')).toBe(GRID.header)
    expect(px('row')).toBe(GRID.row)
  })
})

describe('showsBlockChips', () => {
  it('needs 48 px', () => {
    expect(showsBlockChips(47.9)).toBe(false)
    expect(showsBlockChips(48)).toBe(true)
  })
})
