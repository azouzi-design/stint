import { create } from 'zustand'
import { useSessionStore } from '@/data/session-store'
import type { DateKey } from '@/lib/dates'
import type { PanelName, ViewName } from './types'

export interface ViewStoreState {
  readonly view: ViewName
  readonly date: DateKey
  readonly panel: PanelName | null
  /** The note open in the Notes view; null shows the newest. Null whenever `panel` is not `notes`. */
  readonly note: string | null
  /** Counts back and forward moves, so overlays that keep their own open state can close on one. */
  readonly navigations: number
}

/** Which view, which day and which panel are showing. Screens use the hooks in `hooks.ts`, never this store. */
export const useViewStore = create<ViewStoreState>()(() => ({
  view: 'week',
  date: useSessionStore.getState().today,
  panel: null,
  note: null,
  navigations: 0,
}))
