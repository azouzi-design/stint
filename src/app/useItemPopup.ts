import { useCallback, useEffect, useRef, useState } from 'react'
import { findPopupItem } from '@/data'
import type { ItemCloseReason, ItemTarget } from '@/features/item-popup'
import type { DateKey } from '@/lib/dates'
import type { AnchorGetter } from '@/lib/item-anchor'

interface PopupState extends ItemTarget {
  /** One per opened popup, so switching items mounts a fresh one. */
  readonly key: number
  readonly open: boolean
  /** The view it opened on; any other view closes it. */
  readonly viewKey: string
}

/**
 * The item popup's wiring (spec 0010): which item is open, why it closed and where focus goes, and the flag that
 * makes a click away only close it.
 */
export function useItemPopup(viewKey: string) {
  const [popup, setPopup] = useState<PopupState | null>(null)
  // Read and written inside one event, before React renders again.
  const openId = useRef<string | null>(null)
  const closedBy = useRef<ItemCloseReason>('view')
  const swallow = useRef(false)
  const byKeyboard = useRef(false)
  const nextKey = useRef(0)

  const latest = useRef({ viewKey, popup })
  useEffect(() => {
    latest.current = { viewKey, popup }
  })

  // Capture, so both run before a popup closes on the same press.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      // A grid checkbox leaves an open popup alone, so it is no part of closing one.
      if (event.target instanceof Element && event.target.closest('[data-row-check]') !== null) return
      swallow.current = false
      byKeyboard.current = false
    }
    const onKeyDown = () => {
      byKeyboard.current = true
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  /** `from` is the popup asking: a replaced one can still report a press outside after the next has opened. */
  const onClose = useCallback((reason: ItemCloseReason, from?: number) => {
    if (openId.current === null || (from !== undefined && from !== nextKey.current)) return
    openId.current = null
    closedBy.current = reason
    setPopup((current) => (current === null ? null : { ...current, open: false }))
  }, [])

  const onOpenItem = useCallback(
    (date: DateKey, id: string, getAnchor: AnchorGetter) => {
      // Opening something with no popup still closes an open one.
      if (findPopupItem(id) === undefined) {
        onClose('switch')
        return
      }
      if (openId.current === id) {
        // A click leaves focus on the item; Enter goes back into the title.
        if (byKeyboard.current) {
          setPopup((current) => (current === null ? null : { ...current, focusTitle: current.focusTitle + 1 }))
        }
        return
      }
      openId.current = id
      closedBy.current = 'switch'
      nextKey.current += 1
      const { viewKey: view } = latest.current
      setPopup({ key: nextKey.current, id, date, getAnchor, focusTitle: 0, open: true, viewKey: view })
    },
    [onClose],
  )

  const onRetarget = useCallback((id: string, date: DateKey) => {
    openId.current = id
    setPopup((current) => {
      if (current === null) return null
      const original = current.getAnchor
      return { ...current, id, getAnchor: (other) => original(other ?? { date, id }) }
    })
  }, [])

  const onPressOutside = useCallback(() => {
    swallow.current = true
  }, [])

  /** True when this empty grid click only closes the popup. */
  const takeEmptyClick = useCallback(() => {
    const taken = swallow.current || openId.current !== null
    swallow.current = false
    onClose('outside')
    return taken
  }, [onClose])

  const returnFocus = useCallback((): HTMLElement | null => {
    const current = latest.current.popup
    if (current === null) return null
    const reason = closedBy.current
    switch (reason) {
      case 'escape':
      case 'close-button':
        return current.getAnchor()
      case 'delete':
      case 'gone':
        // No item has an empty id, so this finds the opened day's column or card.
        return current.getAnchor({ date: current.date, id: '' })
      case 'outside':
      case 'switch':
      case 'view':
      case 'notes':
        return null
      default: {
        const unreachable: never = reason
        return unreachable
      }
    }
  }, [])

  const stale = popup !== null && popup.open && popup.viewKey !== viewKey
  useEffect(() => {
    if (stale) onClose('view')
  }, [onClose, stale])

  return {
    target: popup,
    popupKey: popup?.key,
    open: popup !== null && popup.open && !stale,
    onOpenItem,
    onClose,
    onRetarget,
    onPressOutside,
    takeEmptyClick,
    returnFocus,
  }
}
