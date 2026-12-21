import { describe, expect, it } from 'vitest'
import { eventCopyId } from './events'
import { applyMove, applyResize } from './move'
import { routineCopyId } from './routines'
import { selectItemsInRange } from './selectors'
import { deepFreeze, rule, task } from './test-helpers'
import type { EventItem, Item, ProcessItem, RoutineRule, StintItem } from './types'

const TODAY = '2026-12-17'

function event(overrides: Partial<EventItem> = {}): EventItem {
  return {
    type: 'event', id: 'e1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-14' },
    title: 'Sync', startMin: 600, endMin: 660, link: null, notes: null, repeat: null, ...overrides,
  }
}

function stint(overrides: Partial<StintItem> = {}): StintItem {
  return {
    type: 'stint', id: 's1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-14' },
    title: 'Deep', startMin: 540, endMin: 660, focusedMin: 100, status: 'finished', notes: null, ...overrides,
  }
}

function process(overrides: Partial<ProcessItem> = {}): ProcessItem {
  return {
    type: 'process', id: 'p1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-10' },
    text: 'Book', progress: 40, doneOn: null, pauses: [], rank: null, startMin: 480, remind: false, ...overrides,
  }
}

const data = (items: readonly Item[], rules: readonly RoutineRule[] = []) => deepFreeze({ items, rules })

describe('applyMove', () => {
  it('moves an event to a new day and time, keeping its length', () => {
    const result = applyMove(data([event()]), { date: '2026-12-14', id: 'e1' }, { date: '2026-12-16', startMin: 630 }, TODAY)
    expect(result.ok && result.value.items[0]).toMatchObject({ placement: { date: '2026-12-16' }, startMin: 630, endMin: 690 })
    expect(result.ok && result.value.ref).toEqual({ date: '2026-12-16', id: 'e1' })
  })

  it('keeps a block inside its day', () => {
    const result = applyMove(data([event({ startMin: 600, endMin: 720 })]), { date: '2026-12-14', id: 'e1' }, { date: '2026-12-14', startMin: 1400 }, TODAY)
    expect(result.ok && result.value.items[0]).toMatchObject({ startMin: 1320, endMin: 1440 })
  })

  it('returns the same arrays when nothing changes', () => {
    const d = data([event()])
    const result = applyMove(d, { date: '2026-12-14', id: 'e1' }, { date: '2026-12-14', startMin: 600 }, TODAY)
    expect(result.ok && result.value.items).toBe(d.items)
  })

  it('gives a task the last order of a new day, and keeps its order for a time only move', () => {
    const d = data([task('t1', '2026-12-14', { order: 3, startMin: 607 }), task('t2', '2026-12-15', { order: 9 })])
    const day = applyMove(d, { date: '2026-12-14', id: 't1' }, { date: '2026-12-15', startMin: 607 }, TODAY)
    expect(day.ok && day.value.items[0]).toMatchObject({ order: 10, startMin: 607 })
    const time = applyMove(d, { date: '2026-12-14', id: 't1' }, { date: '2026-12-14', startMin: 660 }, TODAY)
    expect(time.ok && time.value.items[0]).toMatchObject({ order: 3, startMin: 660 })
  })

  it('refuses a running Stint and an unknown id', () => {
    const live = data([stint({ status: 'running', endMin: null })])
    expect(applyMove(live, { date: '2026-12-14', id: 's1' }, { date: '2026-12-15', startMin: 60 }, TODAY)).toEqual({ ok: false, error: 'live-stint' })
    expect(applyMove(live, { date: '2026-12-14', id: 'nope' }, { date: '2026-12-15', startMin: 60 }, TODAY)).toEqual({ ok: false, error: 'not-found' })
  })

  it('moves a generated routine copy once, without a duplicate on either day', () => {
    const rules = [rule({ startDate: '2026-12-01', startMin: 480 })]
    const id = routineCopyId('r1', '2026-12-15')
    const result = applyMove(data([], rules), { date: '2026-12-15', id }, { date: '2026-12-16', startMin: 540 }, TODAY)
    if (!result.ok) throw new Error('refused')
    const week = selectItemsInRange(result.value, '2026-12-14', '2026-12-18', TODAY)
    expect(week.get('2026-12-15')?.some((i) => i.id === id)).toBe(false)
    expect(week.get('2026-12-16')?.filter((i) => i.id === id)).toHaveLength(1)
    expect(week.get('2026-12-16')?.filter((i) => i.type === 'routine')).toHaveLength(2)
    expect(week.get('2026-12-17')?.filter((i) => i.type === 'routine')).toHaveLength(1)
  })

  it('moves a weekly event series by the days the copy moved', () => {
    const weekly = event({ repeat: 'weekly' })
    const copy = eventCopyId('e1', '2026-12-21')
    const result = applyMove(data([weekly]), { date: '2026-12-21', id: copy }, { date: '2026-12-23', startMin: 660 }, TODAY)
    if (!result.ok) throw new Error('refused')
    expect(result.value.items[0]).toMatchObject({ placement: { date: '2026-12-16' }, startMin: 660, endMin: 720 })
    expect(result.value.ref).toEqual({ date: '2026-12-23', id: eventCopyId('e1', '2026-12-23') })
  })

  it('moves the series own first day with its own id', () => {
    const result = applyMove(data([event({ repeat: 'daily' })]), { date: '2026-12-14', id: 'e1' }, { date: '2026-12-15', startMin: 600 }, TODAY)
    expect(result.ok && result.value.ref).toEqual({ date: '2026-12-15', id: 'e1' })
  })

  it('moves a monthly series onto the 31st using the short month rule', () => {
    const monthly = event({ repeat: 'monthly', placement: { kind: 'day', date: '2026-11-30' } })
    const result = applyMove(data([monthly]), { date: '2026-12-30', id: eventCopyId('e1', '2026-12-30') }, { date: '2026-12-31', startMin: 600 }, TODAY)
    expect(result.ok && result.value.items[0]).toMatchObject({ placement: { date: '2026-12-01' } })
  })

  describe('processes', () => {
    const ref = { date: '2026-12-17', id: 'p1' }
    it('only changes the time on the same day', () => {
      const result = applyMove(data([process()]), ref, { date: '2026-12-17', startMin: 600 }, TODAY)
      expect(result.ok && result.value.items[0]).toMatchObject({ startMin: 600, pauses: [] })
    })
    it('pauses a started process from tomorrow until the target day', () => {
      const result = applyMove(data([process()]), ref, { date: '2026-12-21', startMin: 480 }, TODAY)
      expect(result.ok && result.value.items[0]).toMatchObject({ pauses: [{ from: '2026-12-18', to: '2026-12-21' }] })
    })
    it('shows on tomorrow when dropped there', () => {
      const result = applyMove(data([process()]), ref, { date: '2026-12-18', startMin: 480 }, TODAY)
      if (!result.ok) throw new Error('refused')
      const week = selectItemsInRange(result.value, '2026-12-17', '2026-12-19', TODAY)
      expect(week.get('2026-12-18')?.map((i) => i.id)).toEqual(['p1'])
    })
    it('resumes when dropped on today', () => {
      const paused = process({ pauses: [{ from: '2026-12-12', to: null }] })
      const result = applyMove(data([paused]), { date: '2026-12-10', id: 'p1' }, { date: TODAY, startMin: 480 }, TODAY)
      expect(result.ok && result.value.items[0]).toMatchObject({ pauses: [{ from: '2026-12-12', to: TODAY }] })
    })
    it('takes the target as its start when it has not started', () => {
      const future = process({ placement: { kind: 'day', date: '2026-12-20' } })
      const result = applyMove(data([future]), { date: '2026-12-20', id: 'p1' }, { date: '2026-12-22', startMin: 480 }, TODAY)
      expect(result.ok && result.value.items[0]).toMatchObject({ placement: { date: '2026-12-22' } })
    })
    it('refuses a finished process and a past day', () => {
      expect(applyMove(data([process({ progress: 100, doneOn: '2026-12-16' })]), ref, { date: '2026-12-18', startMin: 480 }, TODAY)).toEqual({ ok: false, error: 'process-done' })
      expect(applyMove(data([process()]), ref, { date: '2026-12-15', startMin: 480 }, TODAY)).toEqual({ ok: false, error: 'process-past' })
    })
  })
})

describe('applyResize', () => {
  const ref = { date: '2026-12-14', id: 's1' }
  it('lowers a finished Stint focused time to its new length', () => {
    const result = applyResize(data([stint({ startMin: 540, endMin: 660, focusedMin: 100 })]), ref, 570)
    expect(result.ok && result.value.items[0]).toMatchObject({ endMin: 570, focusedMin: 30 })
  })
  it('stops at 15 minutes and at 24:00', () => {
    const short = applyResize(data([event()]), { date: '2026-12-14', id: 'e1' }, 601)
    expect(short.ok && short.value.items[0]).toMatchObject({ endMin: 615 })
    const long = applyResize(data([event()]), { date: '2026-12-14', id: 'e1' }, 2000)
    expect(long.ok && long.value.items[0]).toMatchObject({ endMin: 1440 })
  })
  it('writes a copy resize to the series', () => {
    const result = applyResize(data([event({ repeat: 'weekly' })]), { date: '2026-12-21', id: eventCopyId('e1', '2026-12-21') }, 720)
    expect(result.ok && result.value.items[0]).toMatchObject({ endMin: 720, id: 'e1' })
  })
  it('refuses tasks and running Stints', () => {
    expect(applyResize(data([task('t1', '2026-12-14')]), { date: '2026-12-14', id: 't1' }, 700)).toEqual({ ok: false, error: 'not-resizable' })
    expect(applyResize(data([stint({ status: 'paused', endMin: null })]), ref, 700)).toEqual({ ok: false, error: 'live-stint' })
  })
})
