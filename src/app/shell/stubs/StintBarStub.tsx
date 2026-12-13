import { useRef } from 'react'
import { StintMark } from '@/ui/StintMark'
import { KeyChip } from '@/ui/KeyChip'
import { useShortcut, useShortcutLabel } from '../../shortcuts/hooks'

/** The empty Stint bar. Phase 1: `K` and a click only move focus here; feature 17 starts a Stint. */
export function StintBarStub() {
  const ref = useRef<HTMLButtonElement>(null)
  const key = useShortcutLabel('stint.start')
  const focus = () => ref.current?.focus()
  useShortcut('stint.start', focus)

  return (
    <button
      ref={ref}
      type="button"
      aria-keyshortcuts={key.aria}
      onClick={focus}
      className="flex h-40 w-full items-center gap-8 rounded-12 border border-border bg-background px-10 text-13 shadow-sm outline-hidden select-none focus-visible:shadow-focus"
    >
      <StintMark size={20} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate text-left text-icon">Start a Stint…</span>
      <KeyChip keys={key.shown} />
    </button>
  )
}
