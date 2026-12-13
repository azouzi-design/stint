import { describe, expect, it } from 'vitest'
import { initialsOf } from './initials'

describe('initialsOf', () => {
  it('takes the first letters of the first and last word (covers: AC-5)', () => {
    expect(initialsOf('Alex Martin', 'alex@example.com')).toBe('AM')
    expect(initialsOf('  jean  claude van damme ', 'x@y.z')).toBe('JD')
  })
  it('gives one letter for a single word', () => {
    expect(initialsOf('Alex', 'alex@example.com')).toBe('A')
  })
  it('falls back to the email, then to a question mark', () => {
    expect(initialsOf('', 'zoe@example.com')).toBe('Z')
    expect(initialsOf('   ', '')).toBe('?')
  })
  it('keeps a letter outside the basic Latin range whole', () => {
    expect(initialsOf('Émile Zola', 'e@x.y')).toBe('ÉZ')
  })
})
