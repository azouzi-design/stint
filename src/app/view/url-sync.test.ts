import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setToday } from '@/data'
import { closePanel, goToToday, openNotes, openPanel, selectNote, setDate, setView, step, togglePanel } from './hooks'
import { createMemoryHistory, type HistoryAdapter } from './history-adapter'
import { startUrlSync } from './url-sync'
import { useViewStore } from './view-store'

const TODAY = '2026-12-16'
let stop: () => void = () => undefined

const boot = (search: string) => {
  const history = createMemoryHistory(search)
  stop = startUrlSync(history)
  return history
}

beforeEach(() => setToday(TODAY))
afterEach(() => stop())

const state = () => {
  const { view, date, panel } = useViewStore.getState()
  return { view, date, panel }
}

describe('startUrlSync boot', () => {
  it('opens on week, today and no panel for a bare URL, and writes nothing (covers: AC-7)', () => {
    const history = boot('')
    expect(state()).toEqual({ view: 'week', date: TODAY, panel: null })
    expect(history.entries()).toEqual({ list: [''], index: 0 })
  })
  it('restores view, date and panel from the URL (covers: AC-7)', () => {
    boot('?view=month&date=2026-03-04&panel=plan')
    expect(state()).toEqual({ view: 'month', date: '2026-03-04', panel: 'plan' })
  })
  it('replaces a bad URL with a clean one, without a new entry (covers: AC-7)', () => {
    const history = boot('?view=year&date=2026-13-40&panel=foo&id=story')
    expect(state()).toEqual({ view: 'week', date: TODAY, panel: null })
    expect(history.entries()).toEqual({ list: ['?id=story'], index: 0 })
  })
  it('opens the Notes panel from the URL (covers: AC-7)', () => {
    boot('?panel=notes')
    expect(state().panel).toBe('notes')
  })
})

describe('startUrlSync writes', () => {
  it('pushes an entry for a view or day change and none for the same value (covers: AC-6)', () => {
    const history = boot('')
    step(1)
    setView('month')
    setView('month')
    setDate(state().date)
    expect(history.entries().list).toEqual(['', '?date=2026-12-23', '?date=2026-12-23&view=month'])
  })
  it('replaces for a panel change and removes the key on close (covers: AC-4, AC-7)', () => {
    const history = boot('')
    togglePanel('plan')
    expect(history.entries()).toEqual({ list: ['?panel=plan'], index: 0 })
    togglePanel('stats')
    expect(history.read()).toBe('?panel=stats')
    togglePanel('stats')
    expect(history.entries()).toEqual({ list: [''], index: 0 })
  })
  it('never writes defaults: going back to today and week leaves a bare URL (covers: AC-7)', () => {
    const history = boot('')
    step(1)
    goToToday()
    expect(history.read()).toBe('')
  })
  it('keeps keys it does not own (covers: AC-7)', () => {
    const history = boot('?id=story&viewMode=story')
    step(1)
    openPanel('plan')
    expect(history.read()).toBe('?id=story&viewMode=story&date=2026-12-23&panel=plan')
  })
  it('changes nothing for closePanel with no panel', () => {
    const history = boot('')
    closePanel()
    expect(history.entries()).toEqual({ list: [''], index: 0 })
  })
})

describe('startUrlSync history rule (amends 0005 AC-6, covers: 0007 AC-8)', () => {
  it('replaces for a day move inside the shown month, so arrow keys never fill Back', () => {
    const history = boot('?view=month')
    setDate('2026-12-17')
    setDate('2026-12-18')
    expect(history.entries()).toEqual({ list: ['?view=month&date=2026-12-18'], index: 0 })
  })
  it('replaces for a day move inside the shown week', () => {
    const history = boot('')
    setDate('2026-12-17')
    expect(history.entries().list).toEqual(['?date=2026-12-17'])
  })
  it('pushes for a step into another month', () => {
    const history = boot('?view=month')
    step(1)
    expect(history.entries().list).toHaveLength(2)
  })
  it('pushes for a view change on the same date (W then M)', () => {
    const history = boot('')
    setView('month')
    setView('week')
    expect(history.entries().list).toHaveLength(3)
  })
  it('writes nothing for the same URL', () => {
    const history = boot('?view=month')
    setDate(state().date)
    expect(history.entries().list).toEqual(['?view=month'])
  })
})

describe('startUrlSync back and forward', () => {
  it('returns to the previous view and day and does not write (covers: AC-6)', () => {
    const history = boot('')
    step(1)
    setView('month')
    history.back()
    expect(state()).toEqual({ view: 'week', date: '2026-12-23', panel: null })
    history.back()
    expect(state().date).toBe(TODAY)
    expect(history.entries().list).toHaveLength(3)
    history.forward()
    expect(state().date).toBe('2026-12-23')
  })
  it('counts the move so open overlays can close (covers: AC-9)', () => {
    const history = boot('')
    step(1)
    const before = useViewStore.getState().navigations
    history.back()
    expect(useViewStore.getState().navigations).toBe(before + 1)
  })
  it('keeps the store when the browser refuses a write (covers: AC-7)', () => {
    const base = createMemoryHistory('')
    const failing: HistoryAdapter = {
      ...base,
      push: () => {
        throw new DOMException('too often', 'SecurityError')
      },
    }
    stop = startUrlSync(failing)
    step(1)
    expect(state().date).toBe('2026-12-23')
  })
})

describe('startUrlSync and the open note (spec 0014)', () => {
  const note = () => useViewStore.getState().note

  it('restores the note at boot and cleans one that has no Notes panel (covers: AC-12)', () => {
    boot('?panel=notes&note=a')
    expect(note()).toBe('a')
    stop()
    const history = boot('?note=a')
    expect(note()).toBeNull()
    expect(history.entries()).toEqual({ list: [''], index: 0 })
  })
  it('only ever replaces for opening, selecting and closing (covers: AC-5, AC-7, AC-9)', () => {
    const history = boot('')
    openNotes('a')
    expect(history.entries()).toEqual({ list: ['?panel=notes&note=a'], index: 0 })
    selectNote('b')
    expect(history.entries()).toEqual({ list: ['?panel=notes&note=b'], index: 0 })
    selectNote(null)
    expect(history.entries()).toEqual({ list: ['?panel=notes'], index: 0 })
    selectNote('b')
    closePanel()
    expect(history.entries()).toEqual({ list: [''], index: 0 })
  })
  it('reads the note back from the entry that back and forward land on (covers: AC-9)', () => {
    const history = boot('')
    openNotes('a')
    step(1)
    closePanel()
    history.back()
    expect(note()).toBe('a')
    history.forward()
    expect(note()).toBeNull()
    expect(history.entries().list).toEqual(['?panel=notes&note=a', '?date=2026-12-23'])
  })
})
