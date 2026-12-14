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

  it('trims spaces around a safe link (covers: AC-7)', () => {
    expect(safeHref('  https://luma.com/x  ')).toBe('https://luma.com/x')
  })

  it('accepts an upper case scheme (covers: AC-7)', () => {
    expect(safeHref('HTTPS://luma.com/x')).toBe('HTTPS://luma.com/x')
  })

  it('rejects other schemes like file, ftp and vbscript (covers: AC-7)', () => {
    expect(safeHref('file:///etc/passwd')).toBeUndefined()
    expect(safeHref('ftp://example.com')).toBeUndefined()
    expect(safeHref('vbscript:msgbox(1)')).toBeUndefined()
  })

  it('rejects a javascript link hidden behind a tab or newline (covers: AC-7)', () => {
    expect(safeHref('java\tscript:alert(1)')).toBeUndefined()
    expect(safeHref('java\nscript:alert(1)')).toBeUndefined()
  })
})
