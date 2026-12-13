import { describe, expect, it } from 'vitest'
import { detectApplePlatform } from './platform'

describe('detectApplePlatform', () => {
  it('is false when there is no navigator (covers: AC-11)', () => {
    expect(detectApplePlatform(undefined)).toBe(false)
  })
  it('reads navigator.platform (covers: AC-11)', () => {
    expect(detectApplePlatform({ platform: 'MacIntel' } as Navigator)).toBe(true)
    expect(detectApplePlatform({ platform: 'Win32' } as Navigator)).toBe(false)
  })
  it('prefers userAgentData.platform when the browser has it (covers: AC-11)', () => {
    const nav = { platform: 'Win32', userAgentData: { platform: 'macOS' } } as unknown as Navigator
    expect(detectApplePlatform(nav)).toBe(true)
  })
  it('is false when the platform is empty (covers: AC-11)', () => {
    expect(detectApplePlatform({ platform: '' } as Navigator)).toBe(false)
  })
})
