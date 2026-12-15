import { useMemo } from 'react'
import { useSessionStore } from '@/data/session-store'
import type { DateKey } from '@/lib/dates'
import { formatRangeLabel, isSupportedDate, stepDate, visibleRange } from './range'
import type { PanelName, ViewName } from './types'
import { useViewStore } from './view-store'

/** Switches between week and month view; the same view changes nothing. */
export function setView(view: ViewName): void {
  if (useViewStore.getState().view !== view) useViewStore.setState({ view })
}

/** Moves the anchor day; the same day, or one outside 1970 to 2100, changes nothing. */
export function setDate(date: DateKey): void {
  if (useViewStore.getState().date !== date && isSupportedDate(date)) useViewStore.setState({ date })
}

/** Jumps to today (from the session store, which moves at midnight). */
export function goToToday(): void {
  setDate(useSessionStore.getState().today)
}

/** Steps one week (week view) or one month (month view) back or forward. */
export function step(delta: -1 | 1): void {
  const { view, date } = useViewStore.getState()
  setDate(stepDate(view, date, delta))
}

/** Opens a panel, closing any other. */
export function openPanel(panel: PanelName): void {
  if (useViewStore.getState().panel !== panel) useViewStore.setState({ panel })
}

/** Opens a panel, or closes it when it is already open. */
export function togglePanel(panel: PanelName): void {
  useViewStore.setState((state) => ({ panel: state.panel === panel ? null : panel }))
}

/** Closes the open panel, if any. */
export function closePanel(): void {
  if (useViewStore.getState().panel !== null) useViewStore.setState({ panel: null })
}

/** The current view. */
export function useView(): ViewName {
  return useViewStore((state) => state.view)
}

/** The anchor day. */
export function useDate(): DateKey {
  return useViewStore((state) => state.date)
}

/** The open panel, or null. */
export function usePanel(): PanelName | null {
  return useViewStore((state) => state.panel)
}

/** The first and last day the current view shows. */
export function useVisibleRange(): { readonly from: DateKey; readonly to: DateKey } {
  const view = useView()
  const date = useDate()
  return useMemo(() => visibleRange(view, date), [view, date])
}

/** The date range button's text for the current view and day. */
export function useRangeLabel(): string {
  const view = useView()
  const date = useDate()
  return useMemo(() => formatRangeLabel(view, date), [view, date])
}

/** Goes up by one on every back or forward move. */
export function useNavigationCount(): number {
  return useViewStore((state) => state.navigations)
}
