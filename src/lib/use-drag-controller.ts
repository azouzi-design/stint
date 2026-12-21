import { useEffect, useRef, useState, type RefObject } from 'react'
import type { DateKey, Minutes } from './dates'
import { dragStep, IDLE, startPress, type DragOutcome, type DragRef, type DragState, type Press } from './drag'

/** The box of the column or card under the pointer, in viewport pixels. */
export interface DragRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** What the drag layer draws: the state, the pointer, the box under it and the size of the pressed item. */
export interface DragView {
  readonly state: DragState
  readonly pointer: { readonly x: number; readonly y: number }
  readonly rect: DragRect | null
  /** Where inside the pressed item the pointer took hold, and its size (viewport px). */
  readonly grab: { readonly dx: number; readonly dy: number; readonly width: number; readonly height: number }
}

const IDLE_VIEW: DragView = {
  state: IDLE,
  pointer: { x: 0, y: 0 },
  rect: null,
  grab: { dx: 0, dy: 0, width: 0, height: 0 },
}

export type DragControllerOptions = {
  /** The element that holds the items; one pointerdown listener sits on it. */
  readonly bodyRef: RefObject<HTMLElement | null>
  /** The element that scrolls while the pointer is near its top or bottom edge. */
  readonly scrollRef: RefObject<HTMLElement | null>
  /** `[data-column]` in the week, `[data-day]` in the month. */
  readonly dropSelector: string
  /** The dataset key of that attribute (`column` or `day`). */
  readonly dropKey: 'column' | 'day'
  /** Month cards keep an item's time. */
  readonly keepTime: boolean
  /** Design px kept clear at the scroll area's top (the sticky header). */
  readonly topInset: number
  readonly onFinish: (outcome: Exclude<DragOutcome, { kind: 'click' }>) => void
  /** Called once when a press turns into a drag, so an open popup can close. */
  readonly onStart?: () => void
}

const EDGE = 40
const MAX_SCROLL = 18

const scaleOf = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 14

function rectOf(element: Element): DragRect {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { left, top, width, height }
}

/**
 * Drives moving and resizing for one grid: a delegated pointerdown on the body starts a press, window listeners follow
 * it, Escape cancels, auto scroll runs near the edges and the click that ends a drag is swallowed. The returned view is
 * only read by the drag layer, so a pointer move never renders a column.
 */
export function useDragController(options: DragControllerOptions): DragView {
  const [view, setView] = useState<DragView>(IDLE_VIEW)
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })

  useEffect(() => {
    const body = options.bodyRef.current
    if (body === null) return undefined
    let state: DragState = IDLE
    let pointer = { x: 0, y: 0 }
    let grab = IDLE_VIEW.grab
    let originColumn: Element | null = null
    let frame = 0
    let started = false
    const teardown: (() => void)[] = []

    const publish = (rect: DragRect | null) => setView({ state, pointer, rect, grab })

    const apply = (event: Parameters<typeof dragStep>[1]) => {
      const result = dragStep(state, event, scaleOf())
      state = result.state
      return result.outcome
    }

    /** Swallows the click that ends a drag; the click comes in the same task as the pointerup. */
    const swallowClick = () => {
      const swallow = (event: Event) => {
        event.stopPropagation()
        event.preventDefault()
      }
      window.addEventListener('click', swallow, true)
      setTimeout(() => window.removeEventListener('click', swallow, true), 0)
    }

    /** After an Escape cancel the button is still down: swallow the click of the release, whenever it comes. */
    const swallowRelease = () => {
      const undo = () => {
        window.removeEventListener('pointerup', onRelease, true)
        window.removeEventListener('pointerdown', undo, true)
      }
      const onRelease = () => {
        undo()
        swallowClick()
      }
      window.addEventListener('pointerup', onRelease, true)
      window.addEventListener('pointerdown', undo, true)
    }

    const finish = (outcome: DragOutcome | undefined, buttonDown = false) => {
      teardown.splice(0).forEach((undo) => undo())
      cancelAnimationFrame(frame)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      const wasDragging = started
      started = false
      state = IDLE
      setView(IDLE_VIEW)
      if (outcome === undefined || outcome.kind === 'click') return
      if (wasDragging) {
        if (buttonDown) swallowRelease()
        else swallowClick()
      }
      latest.current.onFinish(outcome)
    }

    const follow = () => {
      if (state.kind === 'idle') return
      const { dropSelector, dropKey } = latest.current
      const resizing = state.press.mode === 'resize'
      const under = document.elementFromPoint(pointer.x, pointer.y)?.closest(dropSelector) ?? null
      const column = resizing ? originColumn : under
      const outcome = apply({
        kind: 'move',
        x: pointer.x,
        y: pointer.y,
        overDate: under === null ? null : ((under as HTMLElement).dataset[dropKey] ?? null),
        columnTop: column === null ? null : column.getBoundingClientRect().top,
      })
      if (outcome !== undefined) return
      if (state.kind !== 'pressed') {
        if (!started) {
          started = true
          document.body.style.userSelect = 'none'
          latest.current.onStart?.()
        }
        publish(column === null ? null : rectOf(column))
      }
    }

    const autoScroll = () => {
      const scroller = latest.current.scrollRef.current
      if (scroller !== null && state.kind !== 'idle' && state.kind !== 'pressed') {
        const scale = scaleOf()
        const box = scroller.getBoundingClientRect()
        const top = box.top + latest.current.topInset * scale
        const edge = EDGE * scale
        const near = pointer.y < top + edge ? -(top + edge - pointer.y) : pointer.y > box.bottom - edge ? pointer.y - (box.bottom - edge) : 0
        if (near !== 0) {
          const before = scroller.scrollTop
          scroller.scrollTop += Math.sign(near) * Math.min(MAX_SCROLL, Math.max(2, (Math.abs(near) / edge) * MAX_SCROLL))
          if (scroller.scrollTop !== before) follow()
        }
      }
      frame = requestAnimationFrame(autoScroll)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || state.kind !== 'idle') return
      const target = event.target instanceof Element ? event.target : null
      if (target === null || target.closest('[data-row-check]') !== null) return
      const resize = target.closest('[data-resize]')
      const item = target.closest<HTMLElement>('[data-item]')
      const column = item?.closest<HTMLElement>(latest.current.dropSelector)
      if (item === null || item === undefined || column === null || column === undefined) return
      if (item.dataset.movable === 'false' || (resize !== null && item.dataset.resizable !== 'true')) return
      const date = column.dataset[latest.current.dropKey]
      const startMin = Number(item.dataset.start)
      if (date === undefined || item.dataset.start === undefined || !Number.isFinite(startMin)) return
      const ref: DragRef = { date, id: item.dataset.item ?? '' }
      const length = item.dataset.length === undefined || item.dataset.length === '' ? null : Number(item.dataset.length)
      const press: Press = {
        ref,
        mode: resize === null ? 'move' : 'resize',
        x: event.clientX,
        y: event.clientY,
        startMin: startMin as Minutes,
        lengthMin: length,
        columnTop: column.getBoundingClientRect().top,
        keepTime: latest.current.keepTime,
      }
      const box = item.getBoundingClientRect()
      grab = { dx: event.clientX - box.left, dy: event.clientY - box.top, width: box.width, height: box.height }
      originColumn = column
      pointer = { x: event.clientX, y: event.clientY }
      state = startPress(press)
      started = false

      const onMove = (move: PointerEvent) => {
        pointer = { x: move.clientX, y: move.clientY }
        follow()
      }
      const onUp = () => finish(apply({ kind: 'up' }))
      const onCancel = () => finish(apply({ kind: 'cancel' }))
      const onKey = (key: KeyboardEvent) => {
        if (key.key !== 'Escape' || state.kind === 'idle') return
        key.preventDefault()
        key.stopPropagation()
        finish(apply({ kind: 'cancel' }), true)
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp, true)
      window.addEventListener('pointercancel', onCancel)
      window.addEventListener('keydown', onKey, true)
      teardown.push(
        () => window.removeEventListener('pointermove', onMove),
        () => window.removeEventListener('pointerup', onUp, true),
        () => window.removeEventListener('pointercancel', onCancel),
        () => window.removeEventListener('keydown', onKey, true),
      )
      frame = requestAnimationFrame(autoScroll)
    }

    body.addEventListener('pointerdown', onPointerDown)
    return () => {
      body.removeEventListener('pointerdown', onPointerDown)
      teardown.splice(0).forEach((undo) => undo())
      cancelAnimationFrame(frame)
      document.body.style.userSelect = ''
    }
    // The listener reads everything else from `latest`.
  }, [options.bodyRef])

  return view
}

/** The date a drag view is over, or null. */
export function overDate(view: DragView): DateKey | null {
  return view.state.kind === 'dragging' ? view.state.overDate : null
}

