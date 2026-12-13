import { describe, expect, it } from 'vitest'
import { formatShortcut, isApplePlatform, toAriaKeyshortcuts } from './keyshortcuts'

describe('toAriaKeyshortcuts', () => {
  it('keeps a single key', () => {
    expect(toAriaKeyshortcuts('C')).toBe('C')
  })

  it('maps the command symbol', () => {
    expect(toAriaKeyshortcuts('⌘+P')).toBe('Meta+P')
  })

  it('maps esc to Escape', () => {
    expect(toAriaKeyshortcuts('⌘+esc')).toBe('Meta+Escape')
  })

  it('maps option, shift and control', () => {
    expect(toAriaKeyshortcuts('⌃+⌥+⇧+K')).toBe('Control+Alt+Shift+K')
  })

  it('ignores spaces around keys', () => {
    expect(toAriaKeyshortcuts(' ⌘ + K ')).toBe('Meta+K')
  })

  it('maps esc in any case (covers: AC-5)', () => {
    expect(toAriaKeyshortcuts('ESC')).toBe('Escape')
  })

  it('returns an empty string for an empty shortcut', () => {
    expect(toAriaKeyshortcuts('')).toBe('')
  })

  it('drops empty parts from a stray plus sign', () => {
    expect(toAriaKeyshortcuts('⌘+')).toBe('Meta')
  })
})

describe('toAriaKeyshortcuts with Mod', () => {
  it('turns Mod into Meta on Apple and Control elsewhere (covers: AC-11)', () => {
    expect(toAriaKeyshortcuts('Mod+P', true)).toBe('Meta+P')
    expect(toAriaKeyshortcuts('Mod+P', false)).toBe('Control+P')
  })
  it('keeps named keys (covers: AC-11)', () => {
    expect(toAriaKeyshortcuts('ArrowLeft')).toBe('ArrowLeft')
    expect(toAriaKeyshortcuts('Escape')).toBe('Escape')
    expect(toAriaKeyshortcuts('Ctrl+K')).toBe('Control+K')
  })
})

describe('formatShortcut', () => {
  it('shows ⌘P on Apple and Ctrl P elsewhere, with no plus (covers: AC-11)', () => {
    expect(formatShortcut('Mod+P', true)).toBe('⌘P')
    expect(formatShortcut('Mod+P', false)).toBe('Ctrl P')
    expect(formatShortcut('Mod+Escape', true)).toBe('⌘Esc')
  })
  it('shows arrows and Esc for named keys, letters in capitals (covers: AC-11)', () => {
    expect(formatShortcut('ArrowLeft', false)).toBe('←')
    expect(formatShortcut('ArrowRight', true)).toBe('→')
    expect(formatShortcut('Escape', true)).toBe('Esc')
    expect(formatShortcut('c', true)).toBe('C')
  })
})

describe('isApplePlatform', () => {
  it('knows Apple platform strings (covers: AC-11)', () => {
    expect(isApplePlatform('MacIntel')).toBe(true)
    expect(isApplePlatform('macOS')).toBe(true)
    expect(isApplePlatform('iPhone')).toBe(true)
    expect(isApplePlatform('Win32')).toBe(false)
    expect(isApplePlatform('Linux x86_64')).toBe(false)
    expect(isApplePlatform('')).toBe(false)
  })
})
