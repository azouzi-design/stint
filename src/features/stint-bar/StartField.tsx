import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type Ref } from 'react'
import { useShortcutLabel } from '@/app'
import type { StintStart } from '@/data'
import { formatLength } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { KeyChip } from '@/ui/KeyChip'
import { StintMark } from '@/ui/StintMark'
import { parseStintStart } from './parse'

export type StartFieldProps = {
  readonly ref?: Ref<HTMLInputElement>
  readonly onStart: (start: StintStart) => void
}

/** The empty Stint bar: a text field that starts a Stint now on `Enter` (`25 Pitch deck`, `1.5h`, or nothing). */
export function StartField({ ref, onStart }: StartFieldProps) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const returnTo = useRef<Element | null>(null)
  const previewId = useId()
  const key = useShortcutLabel('stint.start')
  const parsed = parseStintStart(text)

  const onFocus = (event: FocusEvent) => {
    returnTo.current = event.relatedTarget
    setFocused(true)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!parsed.ok) return
      setText('')
      onStart(parsed.value)
    } else if (event.key === 'Escape') {
      // Handled here, so an open side panel stays open.
      event.preventDefault()
      event.stopPropagation()
      setText('')
      const back = returnTo.current
      if (back instanceof HTMLElement && back.isConnected && back !== document.body) back.focus({ preventScroll: true })
      else event.currentTarget.blur()
    }
  }

  return (
    <label className="flex h-40 w-full cursor-text items-center gap-8 rounded-12 border border-border bg-background px-10 text-13 font-medium shadow-sm focus-within:shadow-focus">
      <StintMark size={20} className="shrink-0" />
      <input
        ref={ref}
        type="text"
        aria-label="Start a Stint"
        aria-keyshortcuts={key.aria}
        aria-invalid={parsed.ok ? undefined : true}
        aria-describedby={focused ? previewId : undefined}
        placeholder="Start a Stint…"
        maxLength={100}
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onFocus={onFocus}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        className="h-full min-w-0 flex-1 truncate bg-transparent outline-hidden placeholder:text-icon"
      />
      {focused ? (
        <span
          id={previewId}
          className={cn(
            'inline-flex h-16 shrink-0 items-center rounded-4 px-4 text-12',
            parsed.ok ? 'bg-input text-foreground-secondary' : 'text-destructive',
          )}
        >
          {!parsed.ok ? '1m to 10h' : parsed.value.plannedMin === null ? 'No timecap' : formatLength(parsed.value.plannedMin)}
        </span>
      ) : (
        <KeyChip keys={key.shown} />
      )}
    </label>
  )
}
