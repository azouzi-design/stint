import { create } from 'zustand'
import { BINDINGS, type BindingId, type ScopeId } from './bindings'
import { resolveBinding, type KeyEventRecord } from './match'
import { IS_APPLE } from './platform'

interface ScopeEntry {
  readonly scope: ScopeId
  readonly token: symbol
}

interface HandlerEntry {
  readonly id: BindingId
  readonly token: symbol
  readonly ref: { readonly current: () => void }
}

interface RegistryState {
  /** `app` is always first and never removed. */
  readonly stack: readonly ScopeEntry[]
  readonly handlers: readonly HandlerEntry[]
}

const APP_TOKEN = Symbol('app')

/** The scope stack and the live handlers. Read through the hooks in `hooks.ts`, never imported by screens. */
export const useRegistry = create<RegistryState>()(() => ({
  stack: [{ scope: 'app', token: APP_TOKEN }],
  handlers: [],
}))

/** Adds a scope entry under a unique token. */
export function addScope(scope: ScopeId, token: symbol): void {
  useRegistry.setState((state) => ({ stack: [...state.stack, { scope, token }] }))
}

/** Removes exactly the entry with this token, wherever it sits in the stack. */
export function removeScope(token: symbol): void {
  useRegistry.setState((state) => ({ stack: state.stack.filter((entry) => entry.token !== token) }))
}

/** Adds a handler. A second live handler for the same id logs in dev; the last one added wins. */
export function addHandler(id: BindingId, token: symbol, ref: { readonly current: () => void }): void {
  if (import.meta.env.DEV && useRegistry.getState().handlers.some((entry) => entry.id === id)) {
    console.error(`Shortcut ${id} has more than one live handler. The last one added wins.`)
  }
  useRegistry.setState((state) => ({ handlers: [...state.handlers, { id, token, ref }] }))
}

/** Removes exactly the handler with this token. */
export function removeHandler(token: symbol): void {
  useRegistry.setState((state) => ({ handlers: state.handlers.filter((entry) => entry.token !== token) }))
}

const toRecord = (event: KeyboardEvent): KeyEventRecord => {
  const target = event.target instanceof HTMLElement ? event.target : null
  return {
    key: event.key,
    metaKey: event.metaKey,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
    repeat: event.repeat,
    isComposing: event.isComposing,
    keyCode: event.keyCode,
    defaultPrevented: event.defaultPrevented,
    target:
      target === null
        ? null
        : { tagName: target.tagName, type: target instanceof HTMLInputElement ? target.type : undefined, isContentEditable: target.isContentEditable },
  }
}

const onKeyDown = (event: KeyboardEvent): void => {
  const { stack, handlers } = useRegistry.getState()
  const id = resolveBinding(
    toRecord(event),
    stack.map((entry) => entry.scope),
    BINDINGS,
    new Set(handlers.map((entry) => entry.id)),
    IS_APPLE,
  )
  if (id === undefined) return
  const handler = handlers.findLast((entry) => entry.id === id)
  if (handler === undefined) return
  event.preventDefault()
  handler.ref.current()
}

/**
 * Starts the one `keydown` listener. It sits on `window` in the bubble phase, so Radix's capture listeners
 * on `document` run first and mark Escape as handled. Returns a function that stops it.
 */
export function startKeyListener(): () => void {
  window.addEventListener('keydown', onKeyDown)
  return () => window.removeEventListener('keydown', onKeyDown)
}
