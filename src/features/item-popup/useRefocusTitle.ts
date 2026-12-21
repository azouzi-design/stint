import { useEffect, useRef } from 'react'

/** The ref for a popup's main text field; each time `focusTitle` goes up, focus moves back into it, caret at the end. */
export function useRefocusTitle<T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(focusTitle: number) {
  const titleRef = useRef<T>(null)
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
