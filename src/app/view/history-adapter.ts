/** The only way the app touches browser history, so stories and tests can swap it. */
export interface HistoryAdapter {
  /** The current query string, with its `?`, or empty. */
  readonly read: () => string
  readonly push: (search: string) => void
  readonly replace: (search: string) => void
  /** Calls `fn` after back or forward; returns a function that stops listening. */
  readonly listen: (fn: () => void) => () => void
}

/** The real `window.history`; the path and the hash stay as they are. */
export function createBrowserHistory(): HistoryAdapter {
  const url = (search: string) => `${window.location.pathname}${search}${window.location.hash}`
  return {
    read: () => window.location.search,
    push: (search) => window.history.pushState(null, '', url(search)),
    replace: (search) => window.history.replaceState(null, '', url(search)),
    listen: (fn) => {
      window.addEventListener('popstate', fn)
      return () => window.removeEventListener('popstate', fn)
    },
  }
}

/** An in memory history for stories and tests. `back()` and `forward()` stand in for the browser buttons. */
export function createMemoryHistory(initialSearch = ''): HistoryAdapter & {
  readonly back: () => void
  readonly forward: () => void
  /** Every entry written so far, oldest first, and which one is current. */
  readonly entries: () => { readonly list: readonly string[]; readonly index: number }
} {
  let list: readonly string[] = [initialSearch]
  let index = 0
  const listeners = new Set<() => void>()
  const move = (to: number) => {
    if (to < 0 || to >= list.length) return
    index = to
    listeners.forEach((fn) => fn())
  }
  return {
    read: () => list[index],
    push: (search) => {
      list = [...list.slice(0, index + 1), search]
      index = list.length - 1
    },
    replace: (search) => {
      list = list.map((entry, at) => (at === index ? search : entry))
    },
    listen: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    back: () => move(index - 1),
    forward: () => move(index + 1),
    entries: () => ({ list, index }),
  }
}
