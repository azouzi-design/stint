import { describe, expect, it } from 'vitest'
import { BINDINGS, type BindingDef } from './bindings'
import { isTypingTarget, resolveBinding, type KeyEventRecord } from './match'

const ALL = new Set<string>(BINDINGS.map((binding) => binding.id))
const press = (key: string, extra: Partial<KeyEventRecord> = {}): KeyEventRecord => ({
  key,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  isComposing: false,
  keyCode: 0,
  defaultPrevented: false,
  target: { tagName: 'BODY', isContentEditable: false },
  ...extra,
})
const resolve = (event: KeyEventRecord, stack: Parameters<typeof resolveBinding>[1] = ['app'], apple = true) =>
  resolveBinding(event, stack, BINDINGS, ALL, apple)

describe('bindings table', () => {
  it('has unique ids and unique (scope, keys) pairs', () => {
    expect(new Set(BINDINGS.map((binding) => binding.id)).size).toBe(BINDINGS.length)
    const pairs = BINDINGS.map((binding) => `${binding.scope}:${binding.keys}`)
    expect(new Set(pairs).size).toBe(pairs.length)
  })
})

describe('resolveBinding', () => {
  it('matches a letter in any case (covers: AC-11)', () => {
    expect(resolve(press('c'))).toBe('shell.dateRange')
    expect(resolve(press('C'))).toBe('shell.dateRange')
    expect(resolve(press('C', { shiftKey: true }))).toBe('shell.dateRange')
  })
  it('matches the typed character, so AZERTY works (covers: AC-11)', () => {
    // The key labeled W on AZERTY is the Z key on QWERTY: `key` is 'w'.
    expect(resolve(press('w', { code: 'KeyZ' } as Partial<KeyEventRecord>))).toBe('view.week')
    expect(resolve(press('m', { code: 'Semicolon' } as Partial<KeyEventRecord>))).toBe('view.month')
  })
  it('matches named keys exactly (covers: AC-6)', () => {
    expect(resolve(press('ArrowLeft'))).toBe('view.previous')
    expect(resolve(press('ArrowRight'))).toBe('view.next')
    expect(resolve(press('Escape'))).toBe('shell.closePanel')
    expect(resolve(press('ArrowLeft', { shiftKey: true }))).toBeUndefined()
  })
  it('ignores unknown keys', () => {
    expect(resolve(press('x'))).toBeUndefined()
  })
  it('does not fire with Meta, Control or Alt held, so copy still works (covers: AC-8)', () => {
    expect(resolve(press('t', { metaKey: true }))).toBeUndefined()
    expect(resolve(press('t', { ctrlKey: true }))).toBeUndefined()
    expect(resolve(press('t', { altKey: true }))).toBeUndefined()
  })
  it('does not fire during composition or on key repeat (covers: AC-8)', () => {
    expect(resolve(press('c', { isComposing: true }))).toBeUndefined()
    expect(resolve(press('Process'))).toBeUndefined()
    expect(resolve(press('c', { keyCode: 229 }))).toBeUndefined()
    expect(resolve(press('ArrowRight', { repeat: true }))).toBeUndefined()
  })
  it('lets a binding opt in to repeat', () => {
    const table: readonly BindingDef[] = [{ id: 'x', keys: 'ArrowRight', scope: 'app', label: 'x', repeat: true }]
    expect(resolveBinding(press('ArrowRight', { repeat: true }), ['app'], table, new Set(['x']), true)).toBe('x')
  })
  it('skips events that are already handled, like Radix closing a layer (covers: AC-9)', () => {
    expect(resolve(press('Escape', { defaultPrevented: true }))).toBeUndefined()
  })
  it('does not fire in text fields (covers: AC-8)', () => {
    for (const target of [
      { tagName: 'INPUT', type: 'text', isContentEditable: false },
      { tagName: 'INPUT', isContentEditable: false },
      { tagName: 'TEXTAREA', isContentEditable: false },
      { tagName: 'SELECT', isContentEditable: false },
      { tagName: 'DIV', isContentEditable: true },
    ]) {
      expect(resolve(press('s', { target }))).toBeUndefined()
    }
  })
  it('still fires on a checkbox, radio or button (covers: AC-8)', () => {
    for (const type of ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file']) {
      expect(resolve(press('s', { target: { tagName: 'INPUT', type, isContentEditable: false } }))).toBe('shell.stats')
    }
  })
  it('lets a whileTyping binding through a text field', () => {
    const table: readonly BindingDef[] = [{ id: 'x', keys: 'Mod+P', scope: 'app', label: 'x', whileTyping: true }]
    const target = { tagName: 'TEXTAREA', isContentEditable: false }
    expect(resolveBinding(press('p', { metaKey: true, target }), ['app'], table, new Set(['x']), true)).toBe('x')
  })
  it('only matches the top scope (covers: AC-9)', () => {
    expect(resolve(press('s'), ['app', 'notes'])).toBeUndefined()
    expect(resolve(press('p'), ['app', 'date-range'])).toBeUndefined()
    expect(resolve(press('Escape'), ['app', 'date-range'])).toBeUndefined()
    expect(resolve(press('c'), ['app', 'date-range'])).toBe('dateRange.close')
    expect(resolve(press('w'), ['app', 'date-range'])).toBe('dateRange.week')
    expect(resolve(press('t'), ['app', 'date-range'])).toBe('dateRange.today')
  })
  it('matches an anyScope binding under any top scope (covers: AC-8, AC-9)', () => {
    const inPopup = ['app', 'item-popup'] as const
    const target = { tagName: 'INPUT', isContentEditable: false }
    expect(resolve(press('p', { metaKey: true, target }), inPopup)).toBe('stint.pause')
    expect(resolve(press('Escape', { metaKey: true, target }), ['app', 'create-menu'])).toBe('stint.stop')
    expect(resolve(press('Escape', { ctrlKey: true }), ['app', 'time-up'], false)).toBe('stint.stop')
    expect(resolve(press('k'), ['app', 'time-up'])).toBeUndefined()
  })
  it('only matches ids with a live handler', () => {
    expect(resolveBinding(press('c'), ['app'], BINDINGS, new Set(), true)).toBeUndefined()
    expect(resolveBinding(press('c'), ['app'], BINDINGS, new Set(['shell.stats']), true)).toBeUndefined()
  })
  it('reads Mod as Meta on Apple and Control elsewhere (covers: AC-11)', () => {
    const table: readonly BindingDef[] = [{ id: 'x', keys: 'Mod+P', scope: 'app', label: 'x' }]
    const handled = new Set(['x'])
    expect(resolveBinding(press('p', { metaKey: true }), ['app'], table, handled, true)).toBe('x')
    expect(resolveBinding(press('p', { ctrlKey: true }), ['app'], table, handled, true)).toBeUndefined()
    expect(resolveBinding(press('p', { ctrlKey: true }), ['app'], table, handled, false)).toBe('x')
    expect(resolveBinding(press('p', { metaKey: true }), ['app'], table, handled, false)).toBeUndefined()
    expect(resolveBinding(press('p'), ['app'], table, handled, true)).toBeUndefined()
  })
})

describe('isTypingTarget', () => {
  it('is false for no target and plain elements', () => {
    expect(isTypingTarget(null)).toBe(false)
    expect(isTypingTarget({ tagName: 'BUTTON', isContentEditable: false })).toBe(false)
  })
})

describe('Shift in a binding (spec 0015 AC-15)', () => {
  const table: readonly BindingDef[] = [{ id: 'item.menu', keys: 'Shift+F10', scope: 'app', label: 'menu' }]
  const run = (event: KeyEventRecord) => resolveBinding(event, ['app'], table, new Set(['item.menu']), true)
  it('needs Shift for a named key and refuses it without', () => {
    expect(run(press('F10', { shiftKey: true }))).toBe('item.menu')
    expect(run(press('F10'))).toBeUndefined()
  })
})
