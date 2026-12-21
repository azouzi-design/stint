import { useId, useRef, useState, type FormEvent } from 'react'
import { Dialog } from 'radix-ui'
import { useShortcutLabel } from '@/app'
import { formatLength } from '@/lib/dates'
import { Button } from '@/ui/Button'
import { TextField } from '@/ui/fields'
import { parseDuration } from './parse'
import { TimeUpDot } from './TimeUpDot'

export type TimeUpDialogProps = {
  readonly open: boolean
  /** The Stint's name; left out when it has none. */
  readonly title: string | null
  readonly plannedMin: number
  /** Escape: hide the screen and leave the time's up bar. */
  readonly onHide: () => void
  readonly onExtend: (minutes: number) => void
  readonly onDone: () => void
  /** The screen has left the page: put focus where it belongs. */
  readonly onClosed: (before: HTMLElement | null) => void
}

type ContentProps = Omit<TimeUpDialogProps, 'open' | 'onClosed'>

function TimeUpForm({ title, plannedMin, onExtend, onDone }: ContentProps) {
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const fieldId = useId()
  const errorId = useId()
  const stop = useShortcutLabel('stint.stop')

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (text.trim() === '') return onDone()
    const parsed = parseDuration(text)
    if (parsed.ok) onExtend(parsed.value)
    else setInvalid(true)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col items-center gap-6 text-center">
      <div className="flex items-center gap-8 pt-10">
        <TimeUpDot className="bg-warning" />
        <span className="text-14 font-semibold tabular-nums">0:00</span>
      </div>
      <Dialog.Title className="text-14 font-semibold">Time’s up</Dialog.Title>
      {title !== null && <p className="w-full truncate px-10 text-13">{title}</p>}
      <p className="text-13 text-foreground-tertiary">{formatLength(plannedMin)} focused</p>
      <div className="flex w-full flex-col gap-4 pt-6 text-left">
        <label htmlFor={fieldId} className="text-12 font-medium text-foreground-tertiary">
          Add more time
        </label>
        <TextField
          id={fieldId}
          placeholder="20m, 1h…"
          autoComplete="off"
          value={text}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(event) => {
            setText(event.target.value)
            setInvalid(false)
          }}
        />
        {invalid && (
          <p id={errorId} className="text-12 text-destructive">
            1m to 10h
          </p>
        )}
      </div>
      <Button size="lg" shortcut={stop.shown} className="w-full" onClick={onDone}>
        Done
      </Button>
    </form>
  )
}

/** The time's up screen: a modal dialog where you add more time or say you are done. A click outside keeps it. */
export function TimeUpDialog({ open, onClosed, ...content }: TimeUpDialogProps) {
  // What held focus in a popup or menu behind the screen, so it can get it back.
  const before = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && content.onHide()}>
      <Dialog.Portal>
        <Dialog.Overlay data-modal-screen className="fixed inset-0 z-50 bg-background/70" />
        <Dialog.Content
          data-modal-screen
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const holder = document.activeElement
            before.current = holder instanceof HTMLElement && holder.closest('[role="dialog"], [role="menu"]') !== null ? holder : null
            const content = event.currentTarget
            if (content instanceof HTMLElement) content.querySelector('input')?.focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            onClosed(before.current)
          }}
          // Escape with a modifier is the stop shortcut (Done), never a hide.
          onEscapeKeyDown={(event) => {
            if (event.metaKey || event.ctrlKey) event.preventDefault()
          }}
          onInteractOutside={(event) => event.preventDefault()}
          className="fixed top-1/2 left-1/2 z-50 w-popup-sm -translate-x-1/2 -translate-y-1/2 rounded-16 border border-border bg-background p-6 text-foreground shadow-overlay outline-hidden"
        >
          <TimeUpForm {...content} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
