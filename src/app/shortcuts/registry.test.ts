import { describe, expect, it } from 'vitest'
import { addHandler, addScope, removeHandler, removeScope, useRegistry } from './registry'

const scopes = () => useRegistry.getState().stack.map((entry) => entry.scope)

describe('scope stack', () => {
  it('starts with app only', () => {
    expect(scopes()).toEqual(['app'])
  })
  it('removes by token, so overlays closing out of order leave the stack right (covers: AC-9)', () => {
    const first = Symbol('first')
    const second = Symbol('second')
    addScope('date-range', first)
    addScope('notes', second)
    removeScope(first)
    expect(scopes()).toEqual(['app', 'notes'])
    removeScope(second)
    expect(scopes()).toEqual(['app'])
  })
  it('survives the mount, unmount, mount cycle of StrictMode (covers: AC-9)', () => {
    const a = Symbol('a')
    const b = Symbol('b')
    addScope('date-range', a)
    removeScope(a)
    addScope('date-range', b)
    expect(scopes()).toEqual(['app', 'date-range'])
    removeScope(b)
    expect(scopes()).toEqual(['app'])
  })
  it('ignores a token that is not there', () => {
    removeScope(Symbol('ghost'))
    expect(scopes()).toEqual(['app'])
  })
})

describe('handlers', () => {
  it('adds and removes by token, and the latest ref is what runs (covers: AC-9)', () => {
    const token = Symbol('h')
    const ref = { current: () => undefined }
    addHandler('view.today', token, ref)
    expect(useRegistry.getState().handlers.map((entry) => entry.id)).toEqual(['view.today'])
    expect(useRegistry.getState().handlers[0].ref).toBe(ref)
    removeHandler(token)
    expect(useRegistry.getState().handlers).toEqual([])
  })
})
