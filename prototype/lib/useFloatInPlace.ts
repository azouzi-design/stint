import { useLayoutEffect, useRef } from 'react'

/**
 * Keeps `box` (position: fixed) over `slot`, as wide as it, while it grows downward over what follows.
 * Fixed so a day's scrolling cell can't clip it; the position follows scrolling and layout changes.
 */
export function useFloatInPlace() {
  const slot = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const place = () => {
    if (!slot.current || !box.current) return
    const { top, left, width } = slot.current.getBoundingClientRect()
    Object.assign(box.current.style, { top: `${top}px`, left: `${left}px`, width: `${width}px` })
  }
  useLayoutEffect(place) // rows above may have changed
  useLayoutEffect(() => {
    window.addEventListener('scroll', place, true) // capture: cells and the page both scroll
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [])
  return { slot, box }
}
