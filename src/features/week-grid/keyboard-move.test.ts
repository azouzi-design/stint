import { describe, expect, it } from 'vitest'
import { keyboardMove } from './keyboard-move'

const keys = (shift: boolean, mod = false, alt = false) => ({ shift, mod, alt })

describe('keyboardMove', () => {
  it('moves 15 minutes or a day with Shift and an arrow', () => {
    expect(keyboardMove('ArrowDown', keys(true))).toEqual({ kind: 'move', days: 0, minutes: 15 })
    expect(keyboardMove('ArrowUp', keys(true))).toEqual({ kind: 'move', days: 0, minutes: -15 })
    expect(keyboardMove('ArrowLeft', keys(true))).toEqual({ kind: 'move', days: -1, minutes: 0 })
    expect(keyboardMove('ArrowRight', keys(true))).toEqual({ kind: 'move', days: 1, minutes: 0 })
  })
  it('changes a block length with Mod+Shift and up or down', () => {
    expect(keyboardMove('ArrowDown', keys(true, true))).toEqual({ kind: 'resize', minutes: 15 })
    expect(keyboardMove('ArrowUp', keys(true, true))).toEqual({ kind: 'resize', minutes: -15 })
    expect(keyboardMove('ArrowLeft', keys(true, true))).toBeUndefined()
  })
  it('leaves plain arrows and Alt to the browser', () => {
    expect(keyboardMove('ArrowDown', keys(false))).toBeUndefined()
    expect(keyboardMove('ArrowLeft', keys(true, false, true))).toBeUndefined()
    expect(keyboardMove('a', keys(true))).toBeUndefined()
  })
})
