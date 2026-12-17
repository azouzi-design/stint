import type { BindingDef, BindingId, ScopeId } from './bindings'

/** The part of an event's target the matcher needs. */
export interface KeyTarget {
  readonly tagName: string
  readonly type?: string
  readonly isContentEditable: boolean
}

/** A plain record of a keydown, so matching is pure and testable without a DOM. */
export interface KeyEventRecord {
  readonly key: string
  readonly metaKey: boolean
  readonly ctrlKey: boolean
  readonly altKey: boolean
  readonly shiftKey: boolean
  readonly repeat: boolean
  readonly isComposing: boolean
  readonly keyCode: number
  readonly defaultPrevented: boolean
  readonly target: KeyTarget | null
}

const NON_TEXT_INPUT_TYPES: readonly string[] = ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file']

/** True when the target takes typed text: textarea, select, content editable, or an input that is not a button like type. */
export function isTypingTarget(target: KeyTarget | null): boolean {
  if (target === null) return false
  if (target.isContentEditable) return true
  const tag = target.tagName.toLowerCase()
  if (tag === 'textarea' || tag === 'select') return true
  if (tag === 'input') return !NON_TEXT_INPUT_TYPES.includes((target.type ?? 'text').toLowerCase())
  return false
}

const matchesKey = (event: KeyEventRecord, binding: BindingDef, apple: boolean): boolean => {
  const parts = binding.keys.split('+')
  const key = parts[parts.length - 1]
  const needsMod = parts.slice(0, -1).includes('Mod')
  const needsShift = parts.slice(0, -1).includes('Shift')
  if (event.altKey) return false
  if (event.metaKey !== (needsMod && apple)) return false
  if (event.ctrlKey !== (needsMod && !apple)) return false
  const isLetter = Array.from(key).length === 1
  // Shift is ignored for letters (Caps Lock, Shift + letter); with a named key it must match the binding (`Shift+F10`).
  if (!isLetter && event.shiftKey !== needsShift) return false
  return isLetter ? event.key.toLowerCase() === key.toLowerCase() : event.key === key
}

/**
 * Finds the binding a keydown triggers, or `undefined`. Rules in order: skip handled, composing and repeated events;
 * match the typed character and the modifiers; skip typing fields unless `whileTyping`; only the top scope matches (or a binding with `anyScope`);
 * only ids with a live handler match.
 */
export function resolveBinding(
  event: KeyEventRecord,
  stack: readonly ScopeId[],
  table: readonly BindingDef[],
  handled: ReadonlySet<string>,
  apple: boolean,
): BindingId | undefined {
  if (event.defaultPrevented || event.isComposing || event.key === 'Process' || event.keyCode === 229) return undefined
  const top = stack[stack.length - 1]
  const typing = isTypingTarget(event.target)
  const found = table.find(
    (binding) =>
      (!event.repeat || binding.repeat === true) &&
      matchesKey(event, binding, apple) &&
      (!typing || binding.whileTyping === true) &&
      (binding.scope === top || binding.anyScope === true) &&
      handled.has(binding.id),
  )
  return found?.id as BindingId | undefined
}
