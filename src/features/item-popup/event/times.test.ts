import { describe, expect, it } from 'vitest'
import { endOptions, lengthOptions, startOptions } from './times'

describe('startOptions', () => {
  it('runs from 00:00 to 23:45', () => {
    const options = startOptions(600)
    expect(options).toHaveLength(96)
    expect(options[0].label).toBe('00:00')
    expect(options[95].label).toBe('23:45')
  })

  it('puts an off grid start in order', () => {
    const labels = startOptions(670).map((option) => option.label)
    expect(labels.slice(labels.indexOf('11:00'), labels.indexOf('11:00') + 3)).toEqual(['11:00', '11:10', '11:15'])
  })
})

describe('endOptions', () => {
  it('runs from 15 minutes after the start to 24:00 with lengths', () => {
    const options = endOptions(660, 720)
    expect(options[0]).toEqual({ value: 675, label: '11:15 · 15m' })
    expect(options.at(-1)).toEqual({ value: 1440, label: '24:00 · 13h' })
  })

  it('keeps grid ends after an off grid start and inserts an off grid end', () => {
    const labels = endOptions(670, 730).map((option) => option.label)
    expect(labels[0]).toBe('11:30 · 20m')
    expect(labels).toContain('12:10 · 1h')
    expect(labels.indexOf('12:10 · 1h')).toBe(labels.indexOf('12:00 · 50m') + 1)
  })
})

describe('the last slot of the day', () => {
  it('offers only 24:00 as the end of a 23:45 start', () => {
    expect(endOptions(1425, 1440)).toEqual([{ value: 1440, label: '24:00 · 15m' }])
    expect(lengthOptions(1425).filter((option) => !option.disabled).map((option) => option.label)).toEqual(['15m'])
  })
})

describe('lengthOptions', () => {
  it('offers the six presets in order and allows one that ends at 24:00 exactly', () => {
    expect(lengthOptions(1320).map((option) => option.label)).toEqual(['15m', '30m', '45m', '1h', '1.5h', '2h'])
    expect(lengthOptions(1320).every((option) => !option.disabled)).toBe(true)
  })

  it('disables a length that would end after midnight', () => {
    expect(lengthOptions(1380).filter((option) => option.disabled).map((option) => option.label)).toEqual(['1.5h', '2h'])
  })
})
