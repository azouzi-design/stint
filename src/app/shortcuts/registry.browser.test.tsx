import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IS_APPLE } from './platform'
import { addHandler, addScope, removeHandler, removeScope, startKeyListener } from './registry'

/** A keydown of `Mod` plus a key on the page body. */
const press = (key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key,
    metaKey: IS_APPLE,
    ctrlKey: !IS_APPLE,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.body.dispatchEvent(event)
  return event
}

describe('anyScope shortcuts in the capture phase (covers: AC-8, AC-9, AC-11)', () => {
  const run = vi.fn()
  /** Stands in for Radix, which listens on `document`. */
  const behind = vi.fn()
  const handler = Symbol('handler')
  const overlay = Symbol('overlay')
  let stop: () => void

  beforeEach(() => {
    run.mockClear()
    behind.mockClear()
    stop = startKeyListener()
    document.addEventListener('keydown', behind, true)
    addScope('item-popup', overlay)
  })
  afterEach(() => {
    removeHandler(handler)
    removeScope(overlay)
    document.removeEventListener('keydown', behind, true)
    stop()
  })

  it('runs under another scope, once, and keeps the event from the page', () => {
    addHandler('stint.stop', handler, { current: run })
    const event = press('Escape')
    expect(run).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    expect(behind).not.toHaveBeenCalled()
  })

  it('swallows a held key without running again', () => {
    addHandler('stint.pause', handler, { current: run })
    const event = press('p', { repeat: true })
    expect(run).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(true)
    expect(behind).not.toHaveBeenCalled()
  })

  it('leaves the keys to the browser with no live handler', () => {
    const event = press('p')
    expect(event.defaultPrevented).toBe(false)
    expect(behind).toHaveBeenCalledTimes(1)
  })
})

describe('a handler that declines (spec 0015 AC-15)', () => {
  const token = Symbol('decline')
  let stop: () => void
  beforeEach(() => {
    stop = startKeyListener()
  })
  afterEach(() => {
    removeHandler(token)
    stop()
  })

  it('leaves the key to the page when it returns false, and takes it otherwise', () => {
    addHandler('item.copy', token, { current: () => false })
    expect(press('c').defaultPrevented).toBe(false)
    removeHandler(token)
    addHandler('item.copy', token, { current: () => undefined })
    expect(press('c').defaultPrevented).toBe(true)
  })
})
