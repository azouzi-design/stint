import { isDateKey, type DateKey } from '@/lib/dates'
import { isSupportedDate } from './range'
import { PANEL_NAMES, VIEW_NAMES, type PanelName, type ViewName } from './types'

/** What the URL carries: the view, the anchor day, the open panel and the open note. */
export interface ViewState {
  readonly view: ViewName
  readonly date: DateKey
  readonly panel: PanelName | null
  readonly note: string | null
}

export type InvalidKey = 'view' | 'date' | 'panel' | 'note'

export interface ParsedUrlState extends ViewState {
  readonly invalid: readonly InvalidKey[]
}

/** An item id as the URL may carry it. A repeat copy id holds a `:`, and notes do not repeat. */
const NOTE_ID = /^[A-Za-z0-9_~-]{1,100}$/

const isOneOf = <T extends string>(allowed: readonly T[], value: string): value is T =>
  (allowed as readonly string[]).includes(value)

/** Reads `view`, `date`, `panel` and `note` (kept only with the Notes panel) from a query string. A missing key takes its default; a bad value takes it too and is listed in `invalid`. Never throws. */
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
  const note = params.get('note')
  let noteValue: string | null = null
  if (note !== null) {
    if (panelValue === 'notes' && NOTE_ID.test(note)) noteValue = note
    else invalid.push('note')
  }
  return { view: viewValue, date: dateValue, panel: panelValue, note: noteValue, invalid }
}

/**
 * The query string (with a leading `?`, or empty) for a state: `current` with `view`, `date`, `panel` and `note` set,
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
  apply('note', state.note ?? '', state.panel !== 'notes' || state.note === null)
  const text = params.toString()
  return text === '' ? '' : `?${text}`
}

/** True when two states mean the same view, day, panel and note. */
export function sameViewState(a: ViewState, b: ViewState): boolean {
  return a.view === b.view && a.date === b.date && a.panel === b.panel && a.note === b.note
}
