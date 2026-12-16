import { describe, expect, it } from 'vitest'
import { richText } from '@/lib/rich-text'
import { deleteItem, updateEvent } from './actions'
import { useDataStore } from './data-store'
import { applyEventPatch, eventCopies, eventCopyId, findEventCopy, findEventSeries } from './events'
import { selectItem, selectItemsInRange } from './selectors'
import { deepFreeze } from './test-helpers'
import type { EventItem, Item } from './types'

const weekly: EventItem = {
  type: 'event',
  id: 'ev',
  order: 1,
  projectId: null,
  placement: { kind: 'day', date: '2026-12-16' },
  title: 'Weekly',
  startMin: 600,
  endMin: 660,
  link: null,
  notes: null,
  repeat: 'weekly',
}

describe('eventCopies', () => {
  it('copies onto scheduled days after the own date only', () => {
    expect(eventCopies([weekly], '2026-12-09', '2026-12-30').map((copy) => copy.id)).toEqual([
      'ev:2026-12-23',
      'ev:2026-12-30',
    ])
  })

  it('clamps a monthly copy across a month end', () => {
    const monthly: EventItem = { ...weekly, repeat: 'monthly', placement: { kind: 'day', date: '2026-03-31' } }
    expect(eventCopies([monthly], '2026-04-01', '2026-05-31').map((copy) => copy.placement.date)).toEqual([
      '2026-04-30',
      '2026-05-31',
    ])
  })

  it('copies nothing without a repeat', () => {
    expect(eventCopies([{ ...weekly, repeat: null }], '2026-12-16', '2027-01-30')).toEqual([])
  })

  it('shows in the range and resolves by copy id', () => {
    const state = { items: [weekly], rules: [] }
    expect(selectItemsInRange(state, '2026-12-23', '2026-12-23', '2026-12-16').get('2026-12-23')).toHaveLength(1)
    expect(selectItem(state, 'ev:2026-12-23')?.placement).toEqual({ kind: 'day', date: '2026-12-23' })
  })
})

describe('findEventSeries', () => {
  it('finds the event by its own id and by a scheduled copy id', () => {
    expect(findEventSeries([weekly], 'ev')).toBe(weekly)
    expect(findEventSeries([weekly], 'ev:2026-12-23')).toBe(weekly)
  })

  it.each(['ev:', 'ev:notadate', 'a:b:2026-12-16', 'ev:2026-12-24', 'ev:2026-12-16', 'other'])(
    'finds nothing for %s',
    (id) => {
      expect(findEventSeries([weekly], id)).toBeUndefined()
    },
  )
})

describe('applyEventPatch', () => {
  it('trims the link and turns an empty one into null', () => {
    expect(applyEventPatch(weekly, { link: '  https://a.example  ' }).link).toBe('https://a.example')
    expect(applyEventPatch({ ...weekly, link: 'x' }, { link: '   ' }).link).toBeNull()
  })

  it('turns notes with no text into null', () => {
    expect(applyEventPatch(weekly, { notes: richText('') }).notes).toBeNull()
    expect(applyEventPatch(weekly, { notes: richText('Hi') }).notes).toEqual(richText('Hi'))
  })

  it('keeps the times inside one day, 15 minutes apart', () => {
    expect(applyEventPatch(weekly, { endMin: 600 }).endMin).toBe(615)
    expect(applyEventPatch(weekly, { endMin: 2000 }).endMin).toBe(1440)
    expect(applyEventPatch(weekly, { startMin: 1439, endMin: 1500 })).toMatchObject({ startMin: 1425, endMin: 1440 })
    expect(applyEventPatch(weekly, { startMin: -5 }).startMin).toBe(0)
  })

  it('keeps the title as typed and returns the same object when nothing changes', () => {
    expect(applyEventPatch(weekly, { title: '  a ' }).title).toBe('  a ')
    expect(applyEventPatch(weekly, { title: 'Weekly', projectId: null })).toBe(weekly)
  })
})

describe('updateEvent and deleteItem', () => {
  const other: EventItem = { ...weekly, id: 'other', repeat: null }

  it('writes a copy id to the series and keeps every other item', () => {
    useDataStore.setState({ items: [weekly, other] })
    const before = useDataStore.getState().items
    updateEvent('ev:2026-12-23', { title: 'Renamed' })
    const after = useDataStore.getState().items
    expect(after).not.toBe(before)
    expect(after[0]).toMatchObject({ id: 'ev', title: 'Renamed' })
    expect(after[1]).toBe(other)
  })

  it('deletes the series by a copy id and ignores an unknown id', () => {
    useDataStore.setState({ items: [weekly, other] })
    const before = useDataStore.getState().items
    deleteItem('nope')
    expect(useDataStore.getState().items).toBe(before)
    deleteItem('ev:2026-12-30')
    expect(useDataStore.getState().items).toEqual([other])
  })
})

/** covers: AC-9, AC-15 */
describe('copies and writes', () => {
  const task: Item = {
    type: 'task',
    id: 'task',
    order: 2,
    projectId: null,
    placement: { kind: 'day', date: '2026-12-16' },
    text: 'Task',
    startMin: 600,
    done: false,
  }

  it('gives a copy every field of its series but the id and the day, without touching the series', () => {
    const series = deepFreeze({ ...weekly, link: 'https://a.example', notes: richText('Hi'), projectId: 'p' })
    expect(findEventCopy([series], 'ev:2026-12-23')).toEqual({
      ...series,
      id: eventCopyId('ev', '2026-12-23'),
      placement: { kind: 'day', date: '2026-12-23' },
    })
  })

  it('has no copy for a stored id or once the repeat is off', () => {
    expect(findEventCopy([weekly], 'ev')).toBeUndefined()
    expect(findEventCopy([{ ...weekly, repeat: null }], 'ev:2026-12-23')).toBeUndefined()
  })

  it('leaves the items array alone for an unknown id, another type or a patch that changes nothing', () => {
    useDataStore.setState({ items: deepFreeze([weekly, task]) })
    const before = useDataStore.getState().items
    updateEvent('nope', { title: 'x' })
    updateEvent('task', { title: 'x' })
    updateEvent('ev', { title: 'Weekly' })
    expect(useDataStore.getState().items).toBe(before)
  })
})
