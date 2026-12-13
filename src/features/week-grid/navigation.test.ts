import { describe, expect, it } from 'vitest'
import { entryPosition, nearestInColumn, nextFocus, type NavColumn } from './navigation'

const columns: readonly NavColumn[] = [
  {
    date: '2026-12-14',
    items: [
      { id: 'a', top: 100 },
      { id: 'b', top: 300 },
    ],
  },
  { date: '2026-12-15', items: [] },
  {
    date: '2026-12-16',
    items: [
      { id: 'c', top: 90 },
      { id: 'd', top: 320 },
      { id: 'e', top: 600 },
    ],
  },
]

describe('nextFocus', () => {
  it('moves up and down inside a day and stops at its ends', () => {
    expect(nextFocus({ date: '2026-12-14', id: 'a' }, 'ArrowDown', columns, false)).toEqual({
      kind: 'item',
      date: '2026-12-14',
      id: 'b',
    })
    expect(nextFocus({ date: '2026-12-14', id: 'b' }, 'ArrowDown', columns, false)).toEqual({
      kind: 'item',
      date: '2026-12-14',
      id: 'b',
    })
    expect(nextFocus({ date: '2026-12-14', id: 'a' }, 'ArrowUp', columns, false)).toEqual({
      kind: 'item',
      date: '2026-12-14',
      id: 'a',
    })
  })
  it('jumps to the first and last item with Home and End', () => {
    expect(nextFocus({ date: '2026-12-16', id: 'd' }, 'Home', columns, false)).toMatchObject({ id: 'c' })
    expect(nextFocus({ date: '2026-12-16', id: 'd' }, 'End', columns, false)).toMatchObject({ id: 'e' })
  })
  it('goes sideways to the item nearest in height, or to an empty column', () => {
    expect(nextFocus({ date: '2026-12-14', id: 'b' }, 'ArrowRight', columns, false)).toEqual({
      kind: 'day',
      date: '2026-12-15',
    })
    expect(nextFocus({ date: '2026-12-15', id: null }, 'ArrowRight', columns, false)).toMatchObject({ id: 'c' })
    expect(nextFocus({ date: '2026-12-16', id: 'd' }, 'ArrowLeft', columns, false)).toEqual({
      kind: 'day',
      date: '2026-12-15',
    })
  })
  it('asks to step the week past an edge, but not when the key is held', () => {
    expect(nextFocus({ date: '2026-12-14', id: 'b' }, 'ArrowLeft', columns, false)).toEqual({
      kind: 'cross',
      direction: -1,
      top: 300,
    })
    expect(nextFocus({ date: '2026-12-16', id: 'e' }, 'ArrowRight', columns, false)).toEqual({
      kind: 'cross',
      direction: 1,
      top: 600,
    })
    expect(nextFocus({ date: '2026-12-16', id: 'e' }, 'ArrowRight', columns, true)).toEqual({ kind: 'none' })
  })
  it('breaks a tie toward the earlier item', () => {
    expect(
      nearestInColumn(
        {
          date: 'x',
          items: [
            { id: 'p', top: 100 },
            { id: 'q', top: 200 },
          ],
        },
        150,
      ),
    ).toMatchObject({ id: 'p' })
  })
})

describe('entryPosition', () => {
  it('prefers the last focused item, then the selected one', () => {
    expect(
      entryPosition(columns, { date: '2026-12-16', id: 'e' }, { date: '2026-12-14', id: 'a' }, '2026-12-14'),
    ).toEqual({ date: '2026-12-16', id: 'e' })
    expect(entryPosition(columns, null, { date: '2026-12-14', id: 'b' }, '2026-12-16')).toEqual({
      date: '2026-12-14',
      id: 'b',
    })
  })
  it('skips an item that is no longer in view', () => {
    expect(entryPosition(columns, { date: '2026-12-21', id: 'zz' }, null, '2026-12-16')).toEqual({
      date: '2026-12-16',
      id: 'c',
    })
  })
  it('falls back to Monday, then to the empty Monday column', () => {
    expect(entryPosition(columns, null, null, '2027-01-01')).toEqual({
      date: '2026-12-14',
      id: 'a',
    })
    expect(entryPosition([{ date: '2026-12-14', items: [] }], null, null, '2027-01-01')).toEqual({
      date: '2026-12-14',
      id: null,
    })
  })
})
