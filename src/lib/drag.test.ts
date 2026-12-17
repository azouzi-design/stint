import { describe, expect, it } from 'vitest'
import { dragStep, IDLE, startPress, type DragEvent, type Press } from './drag'

const press: Press = {
  ref: { date: '2026-12-14', id: 'e1' }, mode: 'move', x: 100, y: 200, startMin: 600, lengthMin: 60, columnTop: 50, keepTime: false,
}
const move = (x: number, y: number, overDate: string | null = '2026-12-14', columnTop: number | null = 50): DragEvent => ({
  kind: 'move', x, y, overDate, columnTop,
})

describe('dragStep', () => {
  it('stays pressed under 4 px and ends as a click', () => {
    const pressed = startPress(press)
    const near = dragStep(pressed, move(102, 202), 1)
    expect(near.state).toBe(pressed)
    expect(dragStep(near.state, { kind: 'up' }, 1).outcome).toEqual({ kind: 'click' })
  })

  it('drags by 15 minute steps from the travel since the press', () => {
    const dragging = dragStep(startPress(press), move(100, 245, '2026-12-16'), 1).state
    expect(dragging).toMatchObject({ kind: 'dragging', overDate: '2026-12-16', startMin: 630 })
    expect(dragStep(dragging, { kind: 'up' }, 1).outcome).toEqual({
      kind: 'move', ref: press.ref, target: { date: '2026-12-16', startMin: 630 },
    })
  })

  it('counts scroll: a column that moved up under the pointer adds travel', () => {
    const dragging = dragStep(startPress(press), move(110, 200, '2026-12-14', 6), 1).state
    expect(dragging).toMatchObject({ startMin: 630 })
  })

  it('keeps the time on a sideways drag', () => {
    const odd = { ...press, startMin: 607 }
    const dragging = dragStep(startPress(odd), move(300, 203, '2026-12-17'), 1).state
    expect(dragging).toMatchObject({ kind: 'dragging', startMin: 607 })
  })

  it('cancels when released outside every column, and on cancel', () => {
    const outside = dragStep(startPress(press), move(900, 200, null, null), 1).state
    expect(dragStep(outside, { kind: 'up' }, 1).outcome).toEqual({ kind: 'cancel' })
    expect(dragStep(outside, { kind: 'cancel' }, 1)).toEqual({ state: IDLE, outcome: { kind: 'cancel' } })
  })

  it('keeps an item time on a month drag', () => {
    const month = { ...press, keepTime: true, lengthMin: null }
    const dragging = dragStep(startPress(month), move(400, 400, '2026-12-20', null), 1).state
    expect(dragStep(dragging, { kind: 'up' }, 1).outcome).toMatchObject({ target: { date: '2026-12-20', startMin: 600 } })
  })

  it('resizes to the 15 minute step under the pointer', () => {
    const resize = { ...press, mode: 'resize' as const }
    // 50 + 88 * 12.5 = 1150 px is 12:30 (750 minutes)
    const resizing = dragStep(startPress(resize), move(100, 1150, '2026-12-14', 50), 1).state
    expect(resizing).toMatchObject({ kind: 'resizing', endMin: 750 })
    expect(dragStep(resizing, { kind: 'up' }, 1).outcome).toEqual({ kind: 'resize', ref: press.ref, endMin: 750 })
  })
})
