import { useEffect, useRef } from 'react'
import { formatShortcut, toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { bindingFor, type BindingId, type ScopeId } from './bindings'
import { IS_APPLE } from './platform'
import { addHandler, addScope, removeHandler, removeScope, useRegistry } from './registry'

/** Runs `run` when the binding's keys are pressed, while mounted and `enabled`. One live handler per id. A handler may return `false` to decline the key, which then goes on to the page. */
export function useShortcut(id: BindingId, run: () => void | false, enabled = true): void {
  const ref = useRef(run)
  useEffect(() => {
    ref.current = run
  })
  useEffect(() => {
    if (!enabled) return
    const token = Symbol(id)
    addHandler(id, token, ref)
    return () => removeHandler(token)
  }, [id, enabled])
}

/** Puts `scope` on top of the scope stack while `active`. Every overlay calls it with its open state. */
export function useScope(scope: ScopeId, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const token = Symbol(scope)
    addScope(scope, token)
    return () => removeScope(token)
  }, [scope, active])
}

/** True while any overlay holds a scope above `app`. */
export function useOverlayOpen(): boolean {
  return useRegistry((state) => state.stack.length > 1)
}

/** The binding's keys as shown on a chip (`⌘P`, `Ctrl P`, `←`) and as an `aria-keyshortcuts` value. */
export function useShortcutLabel(id: BindingId): { readonly shown: string; readonly aria: string } {
  const { keys } = bindingFor(id)
  return { shown: formatShortcut(keys, IS_APPLE), aria: toAriaKeyshortcuts(keys, IS_APPLE) }
}
