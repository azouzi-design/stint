import { useEffect, useRef } from 'react'

/** The ref for a popup's title field; each time `focusTitle` goes up, focus moves back into it, caret at the end. */
export function useRefocusTitle(focusTitle: number) {
  const titleRef = useRef<HTMLInputElement>(null)
  const askedFocus = useRef(focusTitle)
  useEffect(() => {
    if (askedFocus.current === focusTitle) return
    askedFocus.current = focusTitle
    const input = titleRef.current
    input?.focus()
    input?.setSelectionRange(input.value.length, input.value.length)
  }, [focusTitle])
  return titleRef
}
