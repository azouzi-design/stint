import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from './history-adapter'

describe('createMemoryHistory', () => {
  it('starts on the initial search with one entry', () => {
    const history = createMemoryHistory('?view=month')
    expect(history.read()).toBe('?view=month')
    expect(history.entries()).toEqual({ list: ['?view=month'], index: 0 })
  })

  it('push adds an entry and moves to it', () => {
    const history = createMemoryHistory()
    history.push('?date=2026-12-23')
    expect(history.read()).toBe('?date=2026-12-23')
    expect(history.entries()).toEqual({ list: ['', '?date=2026-12-23'], index: 1 })
  })

  it('replace rewrites the current entry without adding one', () => {
    const history = createMemoryHistory()
    history.push('?view=month')
    history.replace('?view=month&panel=plan')
    expect(history.entries()).toEqual({ list: ['', '?view=month&panel=plan'], index: 1 })
  })

  it('back and forward move between entries and tell listeners', () => {
    const history = createMemoryHistory()
    const listener = vi.fn()
    history.listen(listener)
    history.push('?view=month')
    history.back()
    expect(history.read()).toBe('')
    history.forward()
    expect(history.read()).toBe('?view=month')
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('does nothing at either end of the list', () => {
    const history = createMemoryHistory()
    const listener = vi.fn()
    history.listen(listener)
    history.back()
    history.forward()
    expect(listener).not.toHaveBeenCalled()
    expect(history.entries().index).toBe(0)
  })

  it('a push after going back drops the forward entries', () => {
    const history = createMemoryHistory()
    history.push('?a=1')
    history.push('?a=2')
    history.back()
    history.push('?a=3')
    expect(history.entries().list).toEqual(['', '?a=1', '?a=3'])
  })

  it('stops calling a listener after it unsubscribes', () => {
    const history = createMemoryHistory()
    const listener = vi.fn()
    const stop = history.listen(listener)
    history.push('?a=1')
    stop()
    history.back()
    expect(listener).not.toHaveBeenCalled()
  })
})
