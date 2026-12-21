import { describe, expect, it } from 'vitest'
import { applyClear, applyCopy, applyCut, applyPaste, itemMenuState } from './clipboard'
import { routineCopyId } from './routines'
import { selectItemsInRange } from './selectors'
import { deepFreeze, rule, task } from './test-helpers'
import type { EventItem, Item, ProcessItem, RoutineRule, StintItem, TaskItem } from './types'

const TODAY = '2026-12-17'

const event = (o: Partial<EventItem> = {}): EventItem => ({
  type: 'event', id: 'e1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-14' },
  title: 'Sync', startMin: 600, endMin: 660, link: null, notes: null, repeat: null, ...o,
})
const stint = (o: Partial<StintItem> = {}): StintItem => ({
  type: 'stint', id: 's1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-14' },
  title: null, startMin: 540, endMin: 600, focusedMin: 45, status: 'finished', notes: null, ...o,
})
const process = (): ProcessItem => ({
  type: 'process', id: 'p1', order: 1, projectId: null, placement: { kind: 'day', date: '2026-12-10' },
  text: 'Book', progress: 40, doneOn: null, pauses: [], rank: 3, startMin: 480, remind: false,
})
const stintTask = (id: string, done: boolean): TaskItem => ({
  type: 'task', id, order: 1, projectId: null, placement: { kind: 'stint', stintId: 's1' }, text: id, done, startMin: null,
})

const data = (items: readonly Item[], rules: readonly RoutineRule[] = []) => deepFreeze({ items, rules })
let counter = 0
const newId = () => `new${(counter += 1)}`

describe('copy and paste', () => {
  it('pastes a task not done at the target day, keeping its own time', () => {
    const d = data([task('t1', '2026-12-14', { startMin: 607, done: true })])
    const clip = applyCopy(d, { date: '2026-12-14', id: 't1' }, null)
    if (clip === undefined) throw new Error('no clip')
    const result = applyPaste(d, clip, { date: '2026-12-18', startMin: null }, TODAY, newId)
    if (!result.ok) throw new Error('refused')
    expect(result.value.items).toHaveLength(2)
    expect(result.value.items[1]).toMatchObject({ type: 'task', done: false, startMin: 607, placement: { date: '2026-12-18' } })
    expect(result.value.items[1].id).not.toBe('t1')
    expect(result.value.clipboard.mode).toBe('copy')
  })

  it('pastes a Stint with two done tasks as a planned Stint with open tasks', () => {
    const d = data([stint(), stintTask('a', true), stintTask('b', true)])
    const clip = applyCopy(d, { date: '2026-12-14', id: 's1' }, null)
    if (clip === undefined) throw new Error('no clip')
    const result = applyPaste(d, clip, { date: '2026-12-21', startMin: 600 }, TODAY, newId)
    if (!result.ok) throw new Error('refused')
    const added = result.value.items.slice(3)
    expect(added[0]).toMatchObject({ type: 'stint', status: 'finished', focusedMin: 0, startMin: 600, endMin: 660, title: null })
    expect(added.slice(1)).toHaveLength(2)
    added.slice(1).forEach((item) => expect(item).toMatchObject({ type: 'task', done: false, placement: { kind: 'stint', stintId: added[0].id } }))
  })

  it('rounds a live Stint up to 15 minutes, at least 15', () => {
    const live = data([stint({ status: 'running', endMin: null, startMin: 600 })])
    const clip = applyCopy(live, { date: '2026-12-14', id: 's1' }, 607)
    expect(clip?.item).toMatchObject({ endMin: 615 })
    expect(applyCopy(live, { date: '2026-12-14', id: 's1' }, 700)?.item).toMatchObject({ endMin: 705 })
  })

  it('pastes a routine copy as a plain task and a repeating event as a one off', () => {
    const rules = [rule({ startMin: 480 })]
    const d = data([event({ repeat: 'weekly' })], rules)
    const routine = applyCopy(d, { date: '2026-12-15', id: routineCopyId('r1', '2026-12-15') }, null)
    const series = applyCopy(d, { date: '2026-12-21', id: 'e1:2026-12-21' }, null)
    if (routine === undefined || series === undefined) throw new Error('no clip')
    const a = applyPaste(d, routine, { date: '2026-12-16', startMin: null }, TODAY, newId)
    const b = applyPaste(d, series, { date: '2026-12-16', startMin: 700 }, TODAY, newId)
    expect(a.ok && a.value.items.at(-1)).toMatchObject({ type: 'task', text: 'Stretch', done: false, startMin: 480 })
    expect(b.ok && b.value.items.at(-1)).toMatchObject({ type: 'event', repeat: null, startMin: 700, endMin: 760 })
  })

  it('pastes a process at 0% starting on the target day', () => {
    const d = data([process()])
    const clip = applyCopy(d, { date: '2026-12-17', id: 'p1' }, null)
    if (clip === undefined) throw new Error('no clip')
    const result = applyPaste(d, clip, { date: '2026-12-19', startMin: null }, TODAY, newId)
    expect(result.ok && result.value.items.at(-1)).toMatchObject({ progress: 0, rank: null, pauses: [], placement: { date: '2026-12-19' } })
  })

  it('moves a block earlier so it ends by 24:00', () => {
    const d = data([event({ startMin: 600, endMin: 720 })])
    const clip = applyCopy(d, { date: '2026-12-14', id: 'e1' }, null)
    if (clip === undefined) throw new Error('no clip')
    const result = applyPaste(d, clip, { date: '2026-12-15', startMin: 1400 }, TODAY, newId)
    expect(result.ok && result.value.items.at(-1)).toMatchObject({ startMin: 1320, endMin: 1440 })
  })
})

describe('cut', () => {
  it('removes at once, then the first paste is a move with the same id and later pastes are copies', () => {
    const d = data([event()])
    const cut = applyCut(d, { date: '2026-12-14', id: 'e1' })
    if (!cut.ok) throw new Error('refused')
    expect(cut.value.items).toHaveLength(0)
    const first = applyPaste(cut.value, cut.value.clipboard, { date: '2027-01-12', startMin: null }, TODAY, newId)
    if (!first.ok) throw new Error('refused')
    expect(first.value.items[0]).toMatchObject({ id: 'e1', placement: { date: '2027-01-12' }, startMin: 600 })
    expect(first.value.clipboard.mode).toBe('copy')
    const second = applyPaste(first.value, first.value.clipboard, { date: '2027-01-13', startMin: null }, TODAY, newId)
    expect(second.ok && second.value.items).toHaveLength(2)
  })

  it('brings a Stint back with its tasks', () => {
    const d = data([stint(), stintTask('a', false)])
    const cut = applyCut(d, { date: '2026-12-14', id: 's1' })
    if (!cut.ok) throw new Error('refused')
    expect(cut.value.items).toHaveLength(0)
    const back = applyPaste(cut.value, cut.value.clipboard, { date: '2026-12-15', startMin: null }, TODAY, newId)
    expect(back.ok && back.value.items.map((i) => i.id)).toEqual(['s1', 'a'])
  })

  it('keeps the rule on a routine copy and puts it back as a move', () => {
    const rules = [rule({ startMin: 480 })]
    const id = routineCopyId('r1', '2026-12-15')
    const cut = applyCut(data([], rules), { date: '2026-12-15', id })
    if (!cut.ok) throw new Error('refused')
    const back = applyPaste(cut.value, cut.value.clipboard, { date: '2026-12-16', startMin: null }, TODAY, newId)
    if (!back.ok) throw new Error('refused')
    const week = selectItemsInRange(back.value, '2026-12-15', '2026-12-16', TODAY)
    expect(week.get('2026-12-15')?.some((i) => i.id === id)).toBe(false)
    expect(week.get('2026-12-16')?.filter((i) => i.id === id)).toHaveLength(1)
  })

  it('pastes a plain open task when the routine no longer covers the date', () => {
    const rules = [rule({ startMin: 480 })]
    const cut = applyCut(data([], rules), { date: '2026-12-15', id: routineCopyId('r1', '2026-12-15') })
    if (!cut.ok) throw new Error('refused')
    const stopped = { items: cut.value.items, rules: [rule({ startMin: 480, endDate: '2026-12-10' })] }
    const back = applyPaste(stopped, cut.value.clipboard, { date: '2026-12-16', startMin: null }, TODAY, newId)
    expect(back.ok && back.value.items.at(-1)).toMatchObject({ type: 'task', done: false, text: 'Stretch' })
  })

  it('refuses a live Stint and a process', () => {
    expect(applyCut(data([stint({ status: 'running', endMin: null })]), { date: '2026-12-14', id: 's1' })).toMatchObject({ ok: false, error: 'live-stint' })
    expect(applyCut(data([process()]), { date: '2026-12-17', id: 'p1' }).ok).toBe(false)
  })
})

describe('clear', () => {
  it('removes a routine copy for that day only', () => {
    const rules = [rule({ startMin: 480 })]
    const result = applyClear(data([], rules), { date: '2026-12-15', id: routineCopyId('r1', '2026-12-15') })
    if (!result.ok) throw new Error('refused')
    const week = selectItemsInRange(result.value, '2026-12-14', '2026-12-16', TODAY)
    expect(week.get('2026-12-15')).toHaveLength(0)
    expect(week.get('2026-12-16')).toHaveLength(1)
  })
  it('deletes a repeating series, a Stint with its tasks and a process', () => {
    expect(applyClear(data([event({ repeat: 'weekly' })]), { date: '2026-12-21', id: 'e1:2026-12-21' }).ok).toBe(true)
    const s = applyClear(data([stint(), stintTask('a', false)]), { date: '2026-12-14', id: 's1' })
    expect(s.ok && s.value.items).toHaveLength(0)
    const p = applyClear(data([process()]), { date: '2026-12-17', id: 'p1' })
    expect(p.ok && p.value.items).toHaveLength(0)
  })
  it('refuses a live Stint', () => {
    expect(applyClear(data([stint({ status: 'paused', endMin: null })]), { date: '2026-12-14', id: 's1' })).toMatchObject({ ok: false })
  })
})

describe('itemMenuState', () => {
  const clip = { mode: 'copy', item: task('t', '2026-12-14'), tasks: [], fromDate: '2026-12-14' } as const
  it('offers Paste only on empty space, disabled with an empty clipboard', () => {
    expect(itemMenuState(undefined, null)).toEqual({ copy: false, cut: false, paste: false, clear: false })
    expect(itemMenuState(undefined, clip).paste).toBe(true)
  })
  it('limits a live Stint to Copy only, with no Paste, and a process to no Cut', () => {
    expect(itemMenuState(stint({ status: 'running', endMin: null }), clip)).toEqual({ copy: true, cut: false, paste: false, clear: false })
    expect(itemMenuState(process(), null)).toEqual({ copy: true, cut: false, paste: false, clear: true })
  })
})
