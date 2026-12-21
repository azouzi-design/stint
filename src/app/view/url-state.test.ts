import { describe, expect, it } from 'vitest'
import { parseUrlState, toSearch } from './url-state'

const TODAY = '2026-12-16'

describe('parseUrlState', () => {
  it('falls back to week, today and no panel for a bare URL, with nothing invalid (covers: AC-7)', () => {
    expect(parseUrlState('', TODAY)).toEqual({ view: 'week', date: TODAY, panel: null, note: null, invalid: [] })
  })
  it('reads good values, with or without the question mark (covers: AC-7)', () => {
    const expected = { view: 'month', date: '2026-03-04', panel: 'stats', note: null, invalid: [] }
    expect(parseUrlState('?view=month&date=2026-03-04&panel=stats', TODAY)).toEqual(expected)
    expect(parseUrlState('view=month&date=2026-03-04&panel=stats', TODAY)).toEqual(expected)
  })
  it('accepts the notes panel (covers: AC-7)', () => {
    expect(parseUrlState('?panel=notes', TODAY).panel).toBe('notes')
  })
  it('lists every bad value and uses the default for it (covers: AC-7)', () => {
    expect(parseUrlState('?view=year&date=2026-13-40&panel=foo', TODAY)).toEqual({
      view: 'week',
      date: TODAY,
      panel: null,
      note: null,
      invalid: ['view', 'date', 'panel'],
    })
  })
  it('treats an empty value as bad (covers: AC-7)', () => {
    expect(parseUrlState('?view=&date=&panel=', TODAY).invalid).toEqual(['view', 'date', 'panel'])
  })
  it('accepts years 1970 to 2100 only (covers: AC-7)', () => {
    expect(parseUrlState('?date=1969-12-31', TODAY).invalid).toEqual(['date'])
    expect(parseUrlState('?date=1970-01-01', TODAY).invalid).toEqual([])
    expect(parseUrlState('?date=2100-12-31', TODAY).invalid).toEqual([])
    expect(parseUrlState('?date=2101-01-01', TODAY).invalid).toEqual(['date'])
  })
  it('ignores keys it does not own (covers: AC-7)', () => {
    expect(parseUrlState('?id=x&utm_source=a', TODAY).invalid).toEqual([])
  })
})

describe('toSearch', () => {
  const base = { view: 'week', date: TODAY, panel: null, note: null } as const
  it('writes nothing for the defaults (covers: AC-7)', () => {
    expect(toSearch(base, '', TODAY)).toBe('')
  })
  it('writes only what is not the default (covers: AC-7)', () => {
    expect(toSearch({ ...base, view: 'month', panel: 'plan' }, '', TODAY)).toBe('?view=month&panel=plan')
    expect(toSearch({ ...base, date: '2026-12-23' }, '', TODAY)).toBe('?date=2026-12-23')
  })
  it('removes a key that went back to its default (covers: AC-7)', () => {
    expect(toSearch(base, '?view=month&panel=plan', TODAY)).toBe('')
  })
  it('keeps the keys it does not own, in place (covers: AC-7)', () => {
    expect(toSearch({ ...base, date: '2026-12-23' }, '?id=story&viewMode=story&utm_source=a', TODAY)).toBe(
      '?id=story&viewMode=story&utm_source=a&date=2026-12-23',
    )
    expect(toSearch({ ...base, panel: 'stats' }, '?id=story&panel=plan&viewMode=story', TODAY)).toBe(
      '?id=story&panel=stats&viewMode=story',
    )
  })
  it('drops only the bad keys when cleaning a URL (covers: AC-7)', () => {
    const parsed = parseUrlState('?view=month&date=bad&id=x', TODAY)
    expect(toSearch(parsed, '?view=month&date=bad&id=x', TODAY)).toBe('?view=month&id=x')
  })
})

describe('the note key (spec 0014 AC-12)', () => {
  const notes = { view: 'week', date: TODAY, panel: 'notes', note: 'a-b_c~1' } as const

  it('is read and written with the notes panel, after panel', () => {
    expect(parseUrlState('?panel=notes&note=a-b_c~1', TODAY).note).toBe('a-b_c~1')
    expect(toSearch(notes, '', TODAY)).toBe('?panel=notes&note=a-b_c%7E1')
    expect(parseUrlState(toSearch(notes, '', TODAY), TODAY)).toEqual({ ...notes, invalid: [] })
  })
  it('is dropped without the notes panel', () => {
    for (const search of ['?note=x', '?panel=plan&note=x']) {
      expect(parseUrlState(search, TODAY)).toMatchObject({ note: null, invalid: ['note'] })
    }
    expect(toSearch({ ...notes, panel: null }, '?note=x', TODAY)).toBe('')
  })
  it('rejects an empty, too long or odd value', () => {
    for (const bad of ['', 'a%20b', 'event%3A2026-12-16', 'x'.repeat(101)]) {
      expect(parseUrlState(`?panel=notes&note=${bad}`, TODAY).invalid).toEqual(['note'])
    }
    expect(parseUrlState(`?panel=notes&note=${'x'.repeat(100)}`, TODAY).invalid).toEqual([])
  })
})
