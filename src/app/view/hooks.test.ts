import { beforeEach, describe, expect, it } from 'vitest'
import { setToday } from '@/data'
import { closePanel, goToToday, openNotes, openPanel, selectNote, setDate, setView, step, togglePanel } from './hooks'
import { useViewStore } from './view-store'

const reset = () => useViewStore.setState({ view: 'week', date: '2026-12-16', panel: null, note: null, navigations: 0 })
const current = () => {
  const { view, date, panel } = useViewStore.getState()
  return { view, date, panel }
}

beforeEach(() => {
  setToday('2026-12-16')
  reset()
})

describe('view store actions', () => {
  it('goToToday follows the session today, so a new day moves the target (covers: AC-6)', () => {
    setDate('2026-01-05')
    setToday('2027-01-01')
    goToToday()
    expect(current().date).toBe('2027-01-01')
  })

  it('step moves a week in week view and a month in month view (covers: AC-6)', () => {
    step(1)
    expect(current().date).toBe('2026-12-23')
    setView('month')
    step(-1)
    expect(current().date).toBe('2026-11-23')
  })

  it('setView and setDate with the same value keep the same state object (covers: AC-6)', () => {
    const before = useViewStore.getState()
    setView('week')
    setDate('2026-12-16')
    expect(useViewStore.getState()).toBe(before)
  })

  it('setDate ignores a day outside 1970 to 2100, so a pick never leaves the supported window (covers: AC-6)', () => {
    setDate('1969-12-29')
    expect(current().date).toBe('2026-12-16')
    setDate('2101-01-01')
    expect(current().date).toBe('2026-12-16')
    setDate('2100-12-31')
    expect(current().date).toBe('2100-12-31')
  })

  it('openPanel shows one panel at a time (covers: AC-4)', () => {
    openPanel('plan')
    openPanel('stats')
    expect(current().panel).toBe('stats')
  })

  it('togglePanel opens, switches and closes (covers: AC-4)', () => {
    togglePanel('plan')
    expect(current().panel).toBe('plan')
    togglePanel('stats')
    expect(current().panel).toBe('stats')
    togglePanel('stats')
    expect(current().panel).toBeNull()
  })

  it('closePanel with nothing open keeps the same state object (covers: AC-10)', () => {
    const before = useViewStore.getState()
    closePanel()
    expect(useViewStore.getState()).toBe(before)
  })

  it('changing the panel leaves view and day alone', () => {
    setView('month')
    openPanel('plan')
    expect(current()).toEqual({ view: 'month', date: '2026-12-16', panel: 'plan' })
  })
})

describe('the Notes view actions (spec 0014)', () => {
  const state = () => useViewStore.getState()

  beforeEach(reset)

  it('opens on a note in one change, and selects only while open', () => {
    selectNote('a')
    expect(state().note).toBeNull()
    openNotes('a')
    expect(state()).toMatchObject({ panel: 'notes', note: 'a' })
    selectNote('b')
    expect(state().note).toBe('b')
  })

  it('forgets the note when the panel closes or changes', () => {
    for (const leave of [closePanel, () => togglePanel('notes'), () => openPanel('plan')]) {
      openNotes('a')
      leave()
      expect(state().note).toBeNull()
    }
  })
})
