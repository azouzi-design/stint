import { describe, expect, it } from 'vitest'
import { toAriaKeyshortcuts } from './keyshortcuts'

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
})
