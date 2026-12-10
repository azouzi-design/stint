import { describe, expect, it } from 'vitest'
import { safeHref } from './safe-href'

describe('safeHref', () => {
  it('returns an https link', () => {
    expect(safeHref('https://luma.com/x')).toBe('https://luma.com/x')
  })

  it('returns http and mailto links', () => {
    expect(safeHref('http://example.com')).toBe('http://example.com')
    expect(safeHref('mailto:me@example.com')).toBe('mailto:me@example.com')
  })

  it('rejects javascript links', () => {
    expect(safeHref('javascript:alert(1)')).toBeUndefined()
    expect(safeHref('  JavaScript:alert(1)')).toBeUndefined()
  })

  it('rejects data links', () => {
    expect(safeHref('data:text/html,<script>alert(1)</script>')).toBeUndefined()
  })

  it('rejects text that is not a URL', () => {
    expect(safeHref('luma.com/x')).toBeUndefined()
    expect(safeHref('')).toBeUndefined()
  })
})
