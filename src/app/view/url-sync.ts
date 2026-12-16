import { useSessionStore } from '@/data/session-store'
import type { HistoryAdapter } from './history-adapter'
import { parseUrlState, sameViewState, toSearch, type ViewState } from './url-state'
import { visibleRange } from './range'
import { useViewStore } from './view-store'

const today = () => useSessionStore.getState().today

const reportHistoryError = (error: unknown) => {
  // Safari throws a SecurityError when history is written too often. Sentry takes over in feature 34.
  console.warn('Could not update the address bar.', error)
}

const attempt = (write: () => void) => {
  try {
    write()
  } catch (error) {
    reportHistoryError(error)
  }
}

const sameRange = (a: ViewState, b: ViewState): boolean => {
  const first = visibleRange(a.view, a.date)
  const second = visibleRange(b.view, b.date)
  return first.from === second.from && first.to === second.to
}

const pick = (state: ViewState): ViewState => ({ view: state.view, date: state.date, panel: state.panel, note: state.note })

/**
 * Connects the view store to the address bar. Boot reads the URL into the store and cleans bad values;
 * after that every store change is written (a push for a new view or visible range, a replace for the panel, the open note or a day inside the same range), and back or
 * forward reads the URL into the store with writes held back. Returns a function that disconnects.
 */
export function startUrlSync(adapter: HistoryAdapter): () => void {
  const state: { suppressed: boolean } = { suppressed: false }

  const boot = parseUrlState(adapter.read(), today())
  useViewStore.setState(pick(boot))
  if (boot.invalid.length > 0) {
    attempt(() => adapter.replace(toSearch(boot, adapter.read(), today())))
  }

  const stopStore = useViewStore.subscribe((next, previous) => {
    if (state.suppressed) return
    // A new view or a new visible range is a place to go back to; moving between days of the same range is not.
    const moved = next.view !== previous.view || !sameRange(next, previous)
    const dateChanged = next.date !== previous.date
    const panelChanged = next.panel !== previous.panel
    const noteChanged = next.note !== previous.note
    if (!moved && !dateChanged && !panelChanged && !noteChanged) return
    const current = adapter.read()
    if (sameViewState(pick(next), pick(parseUrlState(current, today())))) return
    const search = toSearch(next, current, today())
    attempt(() => (moved ? adapter.push(search) : adapter.replace(search)))
  })

  const stopHistory = adapter.listen(() => {
    state.suppressed = true
    try {
      const parsed = parseUrlState(adapter.read(), today())
      useViewStore.setState((current) => ({ ...pick(parsed), navigations: current.navigations + 1 }))
    } finally {
      state.suppressed = false
    }
  })

  return () => {
    stopStore()
    stopHistory()
  }
}
