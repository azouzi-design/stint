import { useLayoutEffect, useRef } from 'react'
import type { AnchorGetter } from '@/lib/item-anchor'

/**
 * A new time can move the item out of the grid's view, which would hide the popup and drop its focus: follow it,
 * before the popup measures its anchor again. `position` is anything that changes when the item moves.
 */
export function useFollowAnchor(getAnchor: AnchorGetter | (() => HTMLElement | null), position: string): void {
  const shown = useRef(position)
  useLayoutEffect(() => {
    if (shown.current === position) return
    shown.current = position
    getAnchor()?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [getAnchor, position])
}
