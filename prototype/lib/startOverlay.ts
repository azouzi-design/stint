import { create } from 'zustand'

/** Whether the start overlay is open (opened by the navbar button or ⌘K / Ctrl+K). */
export const useStartOverlay = create<{
  open: boolean
  /** The task, routine task or process the Stint is being made from (see StintMenuItem). */
  fromId: string | null
  setOpen: (open: boolean) => void
  openFrom: (fromId: string) => void
}>((set) => ({
  open: false,
  fromId: null,
  setOpen: (open) => set(open ? { open, fromId: null } : { open }),
  openFrom: (fromId) => set({ open: true, fromId }),
}))

/** The time's-up overlay shows while the session is at time's up, unless hidden with Esc.
 *  Keyed by the session's timeUpAt, so the next time's up shows it again. */
export const useTimeUpOverlay = create<{ hiddenFor: string | null }>(() => ({ hiddenFor: null }))

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
/** Label of the start shortcut for this platform. */
export const START_SHORTCUT = isMac ? '⌘K' : 'Ctrl K'
