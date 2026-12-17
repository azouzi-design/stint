import type { DateKey, Minutes } from './dates'
import { pxToMinutes, snapMoveStart, snapResizeEnd } from './time-grid'

/** An item as shown on a day (the same shape as `DayRef` in `@/data`). */
export interface DragRef {
  readonly date: DateKey
  readonly id: string
}

export type DragMode = 'move' | 'resize'

/** What a press on an item knows: where it started and what the item looks like. */
export interface Press {
  readonly ref: DragRef
  readonly mode: DragMode
  readonly x: number
  readonly y: number
  readonly startMin: Minutes
  /** The length of a block; null for a row. */
  readonly lengthMin: number | null
  /** The top of the column the press was in (CSS px). */
  readonly columnTop: number
  /** Month cards keep the item's time and only change the day. */
  readonly keepTime: boolean
}

export type DragState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'pressed'; readonly press: Press }
  | { readonly kind: 'dragging'; readonly press: Press; readonly overDate: DateKey | null; readonly startMin: Minutes }
  | { readonly kind: 'resizing'; readonly press: Press; readonly endMin: Minutes }

export type DragEvent =
  | {
      readonly kind: 'move'
      readonly x: number
      readonly y: number
      /** The date of the column or card under the pointer, null outside every one. */
      readonly overDate: DateKey | null
      /** The top of the column under the pointer (for a resize, of the column it began in); null with none. */
      readonly columnTop: number | null
    }
  | { readonly kind: 'up' }
  | { readonly kind: 'cancel' }

/** What a finished press did. `click` means it never travelled, so the click goes on to open the popup. */
export type DragOutcome =
  | { readonly kind: 'click' }
  | { readonly kind: 'cancel' }
  | { readonly kind: 'move'; readonly ref: DragRef; readonly target: { readonly date: DateKey; readonly startMin: Minutes } }
  | { readonly kind: 'resize'; readonly ref: DragRef; readonly endMin: Minutes }

/** Pointer travel (CSS px) before a press becomes a drag, so a click still opens the popup. */
export const DRAG_THRESHOLD = 4

export const IDLE: DragState = { kind: 'idle' }

/** The state after a press on an item. */
export function startPress(press: Press): DragState {
  return { kind: 'pressed', press }
}

function press(state: DragState): Press | undefined {
  return state.kind === 'idle' ? undefined : state.press
}

/** Minutes of vertical travel from the press to now, both measured from the top of their column. */
function travelMin(p: Press, y: number, columnTop: number, scale: number): number {
  return pxToMinutes(((y - columnTop) - (p.y - p.columnTop)) / scale)
}

/**
 * The drag state machine: a press becomes a drag after 4 px of travel, follows the pointer in 15 minute steps, and ends
 * with an outcome. `scale` is the root font size over 14, to turn CSS px into design px.
 */
export function dragStep(
  state: DragState,
  event: DragEvent,
  scale: number,
): { readonly state: DragState; readonly outcome?: DragOutcome } {
  const p = press(state)
  if (p === undefined) return { state }
  if (event.kind === 'cancel') return { state: IDLE, outcome: { kind: 'cancel' } }
  if (event.kind === 'up') {
    switch (state.kind) {
      case 'pressed':
        return { state: IDLE, outcome: { kind: 'click' } }
      case 'dragging':
        return {
          state: IDLE,
          outcome:
            state.overDate === null
              ? { kind: 'cancel' }
              : { kind: 'move', ref: p.ref, target: { date: state.overDate, startMin: state.startMin } },
        }
      case 'resizing':
        return { state: IDLE, outcome: { kind: 'resize', ref: p.ref, endMin: state.endMin } }
      default:
        return { state: IDLE }
    }
  }
  if (state.kind === 'pressed' && Math.hypot(event.x - p.x, event.y - p.y) < DRAG_THRESHOLD) return { state }
  if (p.mode === 'resize') {
    if (event.columnTop === null) return { state: { kind: 'resizing', press: p, endMin: snapResizeEnd(p.startMin, p.startMin) } }
    const pointerMin = pxToMinutes((event.y - event.columnTop) / scale)
    return { state: { kind: 'resizing', press: p, endMin: snapResizeEnd(p.startMin, pointerMin) } }
  }
  const previous = state.kind === 'dragging' ? state.startMin : p.startMin
  const startMin =
    p.keepTime || event.columnTop === null
      ? p.keepTime
        ? p.startMin
        : previous
      : snapMoveStart(p.startMin, travelMin(p, event.y, event.columnTop, scale), p.lengthMin)
  return { state: { kind: 'dragging', press: p, overDate: event.overDate, startMin } }
}
