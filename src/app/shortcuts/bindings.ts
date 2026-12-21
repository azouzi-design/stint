export type ScopeId = 'app' | 'date-range' | 'account-menu' | 'notes' | 'day-list' | 'create-menu' | 'item-popup' | 'time-up'

export interface BindingDef {
  readonly id: string
  /** One key (`C`, `ArrowLeft`, `Escape`) or `Mod+<key>`. */
  readonly keys: string
  readonly scope: ScopeId
  readonly label: string
  /** Fires even while a text field has focus. */
  readonly whileTyping?: boolean
  /** Fires whatever scope is on top, so it works inside an open popup or menu too. */
  readonly anyScope?: boolean
  /** Fires again on key auto repeat. */
  readonly repeat?: boolean
}

/** Every shortcut in the app. The one place a key is written: chips and `aria-keyshortcuts` read from here. */
export const BINDINGS = [
  { id: 'shell.dateRange', keys: 'C', scope: 'app', label: 'Date range' },
  { id: 'stint.start', keys: 'K', scope: 'app', label: 'Start a Stint' },
  { id: 'stint.pause', keys: 'Mod+P', scope: 'app', label: 'Pause or resume the Stint', whileTyping: true, anyScope: true },
  { id: 'stint.stop', keys: 'Mod+Escape', scope: 'app', label: 'Stop the Stint', whileTyping: true, anyScope: true },
  { id: 'shell.stats', keys: 'S', scope: 'app', label: 'Stats' },
  { id: 'shell.plan', keys: 'P', scope: 'app', label: 'Plan' },
  { id: 'view.week', keys: 'W', scope: 'app', label: 'Weekly' },
  { id: 'view.month', keys: 'M', scope: 'app', label: 'Monthly' },
  { id: 'view.today', keys: 'T', scope: 'app', label: 'Today' },
  { id: 'view.previous', keys: 'ArrowLeft', scope: 'app', label: 'Previous' },
  { id: 'view.next', keys: 'ArrowRight', scope: 'app', label: 'Next' },
  { id: 'shell.closePanel', keys: 'Escape', scope: 'app', label: 'Close panel' },
  { id: 'dateRange.close', keys: 'C', scope: 'date-range', label: 'Close' },
  { id: 'dateRange.week', keys: 'W', scope: 'date-range', label: 'Weekly' },
  { id: 'dateRange.month', keys: 'M', scope: 'date-range', label: 'Monthly' },
  { id: 'dateRange.today', keys: 'T', scope: 'date-range', label: 'Today' },
  { id: 'createMenu.stint', keys: 'S', scope: 'create-menu', label: 'create Stint' },
  { id: 'createMenu.task', keys: 'T', scope: 'create-menu', label: 'create Task' },
  { id: 'createMenu.note', keys: 'N', scope: 'create-menu', label: 'create Note' },
  { id: 'createMenu.event', keys: 'E', scope: 'create-menu', label: 'create Event' },
  { id: 'createMenu.reminder', keys: 'R', scope: 'create-menu', label: 'create Reminder' },
  { id: 'item.copy', keys: 'Mod+C', scope: 'app', label: 'Copy' },
  { id: 'item.cut', keys: 'Mod+X', scope: 'app', label: 'Cut' },
  { id: 'item.paste', keys: 'Mod+V', scope: 'app', label: 'Paste' },
  { id: 'item.clear', keys: 'Backspace', scope: 'app', label: 'Clear' },
  { id: 'item.delete', keys: 'Delete', scope: 'app', label: 'Clear' },
  { id: 'item.menu', keys: 'Shift+F10', scope: 'app', label: 'Open the item menu' },
] as const satisfies readonly BindingDef[]

export type BindingId = (typeof BINDINGS)[number]['id']

/** The table entry for an id. */
export function bindingFor(id: BindingId): BindingDef {
  const found = BINDINGS.find((binding) => binding.id === id)
  if (found === undefined) throw new Error(`Unknown binding ${id}`)
  return found
}
