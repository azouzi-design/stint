import { isDateKey, type DateKey } from '@/lib/dates'
import { isSupportedDate } from './range'
import { PANEL_NAMES, VIEW_NAMES, type PanelName, type ViewName } from './types'

/** What the URL carries: the view, the anchor day and the open panel. */
export interface ViewState {
  readonly view: ViewName
  readonly date: DateKey
  readonly panel: PanelName | null
}

export type InvalidKey = 'view' | 'date' | 'panel'

export interface ParsedUrlState extends ViewState {
  readonly invalid: readonly InvalidKey[]
}

const isOneOf = <T extends string>(allowed: readonly T[], value: string): value is T =>
  (allowed as readonly string[]).includes(value)

/** Reads `view`, `date` and `panel` from a query string. A missing key takes its default; a bad value takes it too and is listed in `invalid`. Never throws. */
export function parseUrlState(search: string, today: DateKey): ParsedUrlState {
  const params = new URLSearchParams(search)
  const view = params.get('view')
  const date = params.get('date')
  const panel = params.get('panel')
  const invalid: InvalidKey[] = []

  let viewValue: ViewName = 'week'
  if (view !== null) {
    if (isOneOf(VIEW_NAMES, view)) viewValue = view
    else invalid.push('view')
  }
  let dateValue: DateKey = today
  if (date !== null) {
    if (isDateKey(date) && isSupportedDate(date)) dateValue = date
    else invalid.push('date')
  }
  let panelValue: PanelName | null = null
  if (panel !== null) {
    if (isOneOf(PANEL_NAMES, panel)) panelValue = panel
    else invalid.push('panel')
  }
  return { view: viewValue, date: dateValue, panel: panelValue, invalid }
}

/**
 * The query string (with a leading `?`, or empty) for a state: `current` with `view`, `date` and `panel` set,
 * or removed when they equal their default. Every other key stays where it was.
 */
export function toSearch(state: ViewState, current: string, today: DateKey): string {
  const params = new URLSearchParams(current)
  const apply = (key: string, value: string, isDefault: boolean) => {
    if (isDefault) params.delete(key)
    else params.set(key, value)
  }
  apply('view', state.view, state.view === 'week')
  apply('date', state.date, state.date === today)
  apply('panel', state.panel ?? '', state.panel === null)
  const text = params.toString()
  return text === '' ? '' : `?${text}`
}

/** True when two states mean the same view, day and panel. */
export function sameViewState(a: ViewState, b: ViewState): boolean {
  return a.view === b.view && a.date === b.date && a.panel === b.panel
}
