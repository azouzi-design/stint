import { describe, expect, it } from 'vitest'
import { menuTarget } from './target'

describe('menuTarget', () => {
  it('pastes at the minute under the pointer in the week, on an item or on empty space', () => {
    expect(menuTarget({ itemId: null, date: '2026-12-15', view: 'week', pointerMinute: 540 })).toEqual({
      paste: { date: '2026-12-15', startMin: 540 },
    })
    expect(menuTarget({ itemId: 't1', date: '2026-12-15', view: 'week', pointerMinute: 555 })).toEqual({
      ref: { date: '2026-12-15', id: 't1' },
      paste: { date: '2026-12-15', startMin: 555 },
    })
  })
  it('keeps the pasted item time in the month and by keyboard', () => {
    expect(menuTarget({ itemId: null, date: '2026-12-15', view: 'month', pointerMinute: 540 }).paste.startMin).toBeNull()
    expect(menuTarget({ itemId: 't1', date: '2026-12-15', view: 'week', pointerMinute: null }).paste.startMin).toBeNull()
  })
})
