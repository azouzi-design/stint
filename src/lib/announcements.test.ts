import { describe, expect, it } from 'vitest'
import { movedMessage, pastedMessage, resizedMessage } from './announcements'

describe('announcements', () => {
  it('says where an item moved', () => {
    expect(movedMessage('2026-12-17', 615, false)).toBe('Moved to Thursday 17 December, 10:15')
    expect(movedMessage('2026-12-17', null, false)).toBe('Moved to Thursday 17 December')
    expect(movedMessage('2026-12-17', 615, true)).toBe('Moved the whole series to Thursday 17 December, 10:15')
  })
  it('says the new end and where a paste landed', () => {
    expect(resizedMessage(690)).toBe('Ends at 11:30')
    expect(pastedMessage('2026-12-18', 540)).toBe('Pasted on Friday 18 December, 09:00')
  })
})
