// The side panels (desktop): Plan (the month's and its weeks' goals, notes, backlog) and Stats (focus time).
// One at a time. "Kept open" (navbar button, P / S, a click on the side tab) is remembered; hover peeks are not.
import { useEffect } from 'react'
import { create } from 'zustand'

export type Panel = 'plan' | 'stats'
const PANELS: Panel[] = ['plan', 'stats']
const KEYS: Record<string, Panel> = { p: 'plan', s: 'stats' }

const KEY = 'side-panel-open'
const OLD_KEY = 'plan-drawer-open' // before Stats: '1' = Plan kept open

/** Room the month grid leaves on the right while a panel is kept open (its width: 22rem). */
export const PLAN_ROOM = 'mr-[22rem]'

const saved = (): Panel | null => {
  try {
    const v = localStorage.getItem(KEY)
    if (v !== null) return PANELS.includes(v as Panel) ? (v as Panel) : null
    return localStorage.getItem(OLD_KEY) === '1' ? 'plan' : null
  } catch {
    return null
  }
}

export const usePlan = create<{
  /** The panel kept open. */
  pinned: Panel | null
  /** The panel peeking (hovered, not kept open): the other side tabs hide meanwhile. */
  peek: Panel | null
  toggle: (p: Panel) => void
}>((set, get) => ({
  pinned: saved(),
  peek: null,
  toggle: (p) => {
    const pinned = get().pinned === p ? null : p
    try {
      localStorage.setItem(KEY, pinned ?? '')
    } catch {
      /* storage blocked: open for this visit only */
    }
    set({ pinned })
  },
}))

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** P / S open or close their panel (unless typing, or a selected row took the key to start a new row). */
export function usePanelKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const panel = KEYS[e.key.toLowerCase()]
      if (!panel) return
      e.preventDefault()
      usePlan.getState().toggle(panel)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
