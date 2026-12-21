import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { DAY_HEIGHT, GRID, minuteToY, pxToMinutes, rem, snapDown, snapMoveStart, snapResizeEnd, yToMinute, showsBlockChips } from './time-grid'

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

describe('snapMoveStart', () => {
  it('keeps the start when the travel rounds to nothing', () => {
    expect(snapMoveStart(607, 6, null)).toBe(607)
    expect(snapMoveStart(607, 0, 60)).toBe(607)
  })
  it('moves in 15 minute steps and stays inside the day', () => {
    expect(snapMoveStart(600, 30, 60)).toBe(630)
    expect(snapMoveStart(607, 16, null)).toBe(630)
    expect(snapMoveStart(1200, 600, 120)).toBe(1320)
    expect(snapMoveStart(1200, 600, null)).toBe(1425)
    expect(snapMoveStart(60, -600, 60)).toBe(0)
  })
})

describe('snapResizeEnd', () => {
  it('rounds to the nearest 15 and keeps at least 15 minutes', () => {
    expect(snapResizeEnd(600, 700)).toBe(705)
    expect(snapResizeEnd(607, 610)).toBe(630)
    expect(snapResizeEnd(600, 0)).toBe(615)
  })
  it('stops at 24:00', () => {
    expect(snapResizeEnd(600, 5000)).toBe(1440)
    expect(snapResizeEnd(1430, 1440)).toBe(1440)
  })
})

describe('pxToMinutes', () => {
  it('is 60 minutes per hour of pixels', () => {
    expect(pxToMinutes(88)).toBe(60)
  })
})
