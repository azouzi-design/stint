import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn', () => {
  it('keeps a type size next to a text color', () => {
    expect(cn('text-12', 'text-icon')).toBe('text-12 text-icon')
  })

  it('lets the later type size win', () => {
    expect(cn('text-12', 'text-14')).toBe('text-14')
  })

  it('lets the later text color win', () => {
    expect(cn('text-icon text-13', 'text-foreground')).toBe('text-13 text-foreground')
  })

  it('merges radius tokens', () => {
    expect(cn('rounded-12', 'rounded-4')).toBe('rounded-4')
  })

  it('merges shadow tokens', () => {
    expect(cn('shadow-sm', 'shadow-overlay')).toBe('shadow-overlay')
  })

  it('keeps a shadow size next to a shadow color', () => {
    expect(cn('shadow-focus', 'shadow-ring')).toBe('shadow-focus shadow-ring')
  })

  it('merges numeric spacing', () => {
    expect(cn('p-10', 'p-6')).toBe('p-6')
  })

  it('drops falsy values', () => {
    expect(cn('px-4', false, undefined, null, 'gap-2')).toBe('px-4 gap-2')
  })

  it('merges the inverse colors like any other color', () => {
    expect(cn('bg-inverse', 'bg-inverse-hover')).toBe('bg-inverse-hover')
  })

  it('keeps a type size next to a font weight', () => {
    expect(cn('text-13 font-medium', 'text-12')).toBe('font-medium text-12')
  })
})
