// The Plan drawer (desktop): the month's and its weeks' goals, notes and backlog, in a side panel.
// "Kept open" (Plan button, P, a click on the side tab) is remembered; hover peeks are not.
import { useEffect } from 'react'
import { create } from 'zustand'

const KEY = 'plan-drawer-open'

/** Room the month grid leaves on the right while the drawer is kept open (its width: 22rem). */
export const PLAN_ROOM = 'mr-[22rem]'

const saved = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const usePlan = create<{ pinned: boolean; toggle: () => void }>((set, get) => ({
  pinned: saved(),
  toggle: () => {
    const pinned = !get().pinned
    try {
      localStorage.setItem(KEY, pinned ? '1' : '0')
    } catch {
      /* storage blocked: open for this visit only */
    }
    set({ pinned })
  },
}))

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** P opens / closes the drawer (unless typing, or a selected row took the key to start a new row). */
export function usePlanKey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      if (e.key.toLowerCase() !== 'p') return
      e.preventDefault()
      usePlan.getState().toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
