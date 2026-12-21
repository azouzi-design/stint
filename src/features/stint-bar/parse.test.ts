import { describe, expect, it } from 'vitest'
import { formatStintTime } from './format'
import { parseDuration, parseStintStart } from './parse'

const start = (plannedMin: number | null, title: string | null) => ({ ok: true, value: { plannedMin, title } })

describe('parseStintStart (AC-3)', () => {
  it.each([
    ['', start(null, null)],
    ['   ', start(null, null)],
    ['25', start(25, null)],
    ['25m', start(25, null)],
    ['45 min', start(45, null)],
    ['90m Write brief', start(90, 'Write brief')],
    ['1.5h', start(90, null)],
    ['1,5 h deck', start(90, 'deck')],
    ['2hrs', start(120, null)],
    ['1h45m', start(105, null)],
    ['3 meetings', start(3, 'meetings')],
    ['25  Pitch   deck ', start(25, 'Pitch   deck')],
    ['600', start(600, null)],
    ['10h', start(600, null)],
    ['2nd draft', start(null, '2nd draft')],
    ['Inbox zero', start(null, 'Inbox zero')],
  ])('reads %j', (text, expected) => {
    expect(parseStintStart(text)).toEqual(expected)
  })

  // Unknown unit spellings are part of the name, and the compact form may run past 59 minutes.
  it.each([
    ['25mins', start(null, '25mins')],
    ['1h5', start(null, '1h5')],
    ['1h90m', start(150, null)],
  ])('reads the edge %j', (text, expected) => {
    expect(parseStintStart(text)).toEqual(expected)
  })

  it.each(['0', '601', '2024 plan', '11h', '1.55h', '2.5', '1.5m'])('refuses %j', (text) => {
    expect(parseStintStart(text).ok).toBe(false)
  })
})

describe('parseDuration (AC-15)', () => {
  it('takes a length and nothing else', () => {
    expect(parseDuration(' 20m ')).toEqual({ ok: true, value: 20 })
    expect(parseDuration('1h')).toEqual({ ok: true, value: 60 })
    expect(parseDuration('20 more')).toEqual({ ok: false, error: 'format' })
    expect(parseDuration('')).toEqual({ ok: false, error: 'format' })
    expect(parseDuration('601')).toEqual({ ok: false, error: 'range' })
  })
})

describe('formatStintTime (AC-7)', () => {
  it('rounds a countdown up and a count up down', () => {
    expect(formatStintTime(50 * 60_000, 'left').shown).toBe('50:00')
    expect(formatStintTime(1, 'left').shown).toBe('0:01')
    expect(formatStintTime(0, 'left').shown).toBe('0:00')
    expect(formatStintTime(999).shown).toBe('0:00')
    expect(formatStintTime(-5000).shown).toBe('0:00')
  })
  it('adds hours from one hour', () => {
    expect(formatStintTime(3_909_000)).toEqual({ shown: '1:05:09', spoken: '1 hour 5 minutes 9 seconds' })
    expect(formatStintTime(768_000).spoken).toBe('12 minutes 48 seconds')
    expect(formatStintTime(20 * 60_000).spoken).toBe('20 minutes')
    expect(formatStintTime(0).spoken).toBe('0 seconds')
  })
})
