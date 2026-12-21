import { describe, expect, it } from 'vitest'
import { applyProcessPatch, isProcessShownOn } from './processes'
import { deepFreeze } from './test-helpers'
import type { ProcessItem } from './types'

function process(overrides: Partial<ProcessItem> = {}): ProcessItem {
  return {
    type: 'process',
    id: 'p1',
    order: 100,
    projectId: null,
    placement: { kind: 'day', date: '2026-12-10' },
    text: 'Learn',
    progress: 30,
    doneOn: null,
    pauses: [],
    rank: null,
    startMin: 0,
    remind: false,
    ...overrides,
  }
}

const TODAY = '2026-12-13'

describe('isProcessShownOn', () => {
  it('shows an open process from its start day through today', () => {
    expect(isProcessShownOn(process(), '2026-12-10', TODAY)).toBe(true)
    expect(isProcessShownOn(process(), '2026-12-12', TODAY)).toBe(true)
    expect(isProcessShownOn(process(), TODAY, TODAY)).toBe(true)
  })

  it('does not show before the start day or after today', () => {
    expect(isProcessShownOn(process(), '2026-12-09', TODAY)).toBe(false)
    expect(isProcessShownOn(process(), '2026-12-14', TODAY)).toBe(false)
  })

  it('always shows on the start day, even a future one', () => {
    const future = process({ placement: { kind: 'day', date: '2026-12-20' } })
    expect(isProcessShownOn(future, '2026-12-20', TODAY)).toBe(true)
    expect(isProcessShownOn(future, '2026-12-19', TODAY)).toBe(false)
    expect(isProcessShownOn(future, '2026-12-21', TODAY)).toBe(false)
  })

  it('shows a done process through its done day and no further', () => {
    const done = process({ progress: 100, doneOn: '2026-12-11' })
    expect(isProcessShownOn(done, '2026-12-11', TODAY)).toBe(true)
    expect(isProcessShownOn(done, '2026-12-12', TODAY)).toBe(false)
  })

  it('hides a paused range, with from included and to excluded', () => {
    const paused = process({ pauses: [{ from: '2026-12-11', to: '2026-12-12' }] })
    expect(isProcessShownOn(paused, '2026-12-10', TODAY)).toBe(true)
    expect(isProcessShownOn(paused, '2026-12-11', TODAY)).toBe(false)
    expect(isProcessShownOn(paused, '2026-12-12', TODAY)).toBe(true)
  })

  it('hides every later day while paused until resumed', () => {
    const paused = process({ pauses: [{ from: '2026-12-11', to: null }] })
    expect(isProcessShownOn(paused, '2026-12-10', TODAY)).toBe(true)
    expect(isProcessShownOn(paused, '2026-12-11', TODAY)).toBe(false)
    expect(isProcessShownOn(paused, TODAY, TODAY)).toBe(false)
  })

  it('still shows the start day when a pause begins on it', () => {
    const paused = process({ pauses: [{ from: '2026-12-10', to: null }] })
    expect(isProcessShownOn(paused, '2026-12-10', TODAY)).toBe(true)
  })
})

describe('applyProcessPatch', () => {
  it('clamps and rounds progress', () => {
    expect(applyProcessPatch(process(), { progress: 140 }, TODAY).progress).toBe(100)
    expect(applyProcessPatch(process(), { progress: -3 }, TODAY).progress).toBe(0)
    expect(applyProcessPatch(process(), { progress: 41.6 }, TODAY).progress).toBe(42)
  })

  it('finishes on the later of today and the start day, and reopens below 100', () => {
    const done = applyProcessPatch(deepFreeze(process()), { progress: 100 }, TODAY)
    expect(done.doneOn).toBe(TODAY)
    expect(applyProcessPatch(process({ placement: { kind: 'day', date: '2026-12-20' } }), { progress: 100 }, TODAY).doneOn).toBe(
      '2026-12-20',
    )
    expect(applyProcessPatch(done, { progress: 99 }, TODAY).doneOn).toBeNull()
  })

  it('keeps doneOn while it stays at 100', () => {
    const done = process({ progress: 100, doneOn: '2026-12-11' })
    expect(applyProcessPatch(done, { text: 'Read' }, TODAY).doneOn).toBe('2026-12-11')
  })

  it('returns the same object when nothing changes', () => {
    const open = process()
    expect(applyProcessPatch(open, { progress: 30, text: 'Learn' }, TODAY)).toBe(open)
  })
})
