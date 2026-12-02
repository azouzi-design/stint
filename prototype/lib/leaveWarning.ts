// "Leave site?" while a Stint counts down: the time's-up alarm only rings in an open tab, so closing
// the last one would lose it. Browsers can't tell a close from a reload, so two cases are skipped:
//   - a reload from the keyboard (⌘R / ⇧⌘R / Ctrl+R / F5): the page comes straight back and still rings;
//   - another Stint tab is open in this browser: that one still rings.
// The browser's own reload button (↻) can't be seen by the page, so it still asks ("Reload site?").
import { useEffect } from 'react'

/** Ids of the other signed-in Stint tabs in this browser (they announce themselves on a BroadcastChannel). */
const otherTabs = new Set<string>()
const TAB_ID = crypto.randomUUID()
/** A keyboard reload is followed by `beforeunload` right away; this window is generous. */
const RELOAD_KEY_MS = 1000

type TabMessage = { type: 'hello' | 'here' | 'bye'; id: string }

/** Mount once in the signed-in app: keeps `otherTabs` current. */
export function useTabPresence() {
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel('stint-app-tabs')
    const send = (type: TabMessage['type']) => channel.postMessage({ type, id: TAB_ID } satisfies TabMessage)
    channel.onmessage = ({ data }: MessageEvent<TabMessage>) => {
      if (data.type === 'bye') return void otherTabs.delete(data.id)
      otherTabs.add(data.id)
      if (data.type === 'hello') send('here') // a new tab: tell it we're here too
    }
    const onHide = () => send('bye')
    // Back from the back/forward cache: the others dropped us at pagehide.
    const onShow = (e: PageTransitionEvent) => e.persisted && send('hello')
    send('hello')
    window.addEventListener('pagehide', onHide)
    window.addEventListener('pageshow', onShow)
    return () => {
      send('bye')
      otherTabs.clear()
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('pageshow', onShow)
      channel.close()
    }
  }, [])
}

/** While `pending` (a Stint with a time's up still to come), closing the tab asks first. */
export function useLeaveWarning(pending: boolean) {
  useEffect(() => {
    if (!pending) return
    let reloadKeyAt = 0
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'r')) reloadKeyAt = Date.now()
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (Date.now() - reloadKeyAt < RELOAD_KEY_MS || otherTabs.size > 0) return
      e.preventDefault()
    }
    // Capture: the row editor may stop key events from bubbling.
    window.addEventListener('keydown', onKeyDown, { capture: true })
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true })
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [pending])
}
