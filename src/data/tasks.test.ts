import { describe, expect, it } from 'vitest'
import { applyTaskPatch } from './tasks'
import { deepFreeze, task } from './test-helpers'

describe('applyTaskPatch', () => {
  const stored = deepFreeze(task('a', '2026-12-13'))

  it('keeps the text as typed and changes done', () => {
    expect(applyTaskPatch(stored, { text: ' b ' }).text).toBe(' b ')
    expect(applyTaskPatch(stored, { done: true }).done).toBe(true)
  })

  it('returns the same object when nothing changes', () => {
    expect(applyTaskPatch(stored, { text: 'a', done: false })).toBe(stored)
    expect(applyTaskPatch(stored, {})).toBe(stored)
  })
})
