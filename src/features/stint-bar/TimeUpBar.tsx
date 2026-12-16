import type { Ref } from 'react'
import { useShortcutLabel } from '@/app'
import { KeyChip } from '@/ui/KeyChip'
import { TimeUpDot } from './TimeUpDot'

export type TimeUpBarProps = {
  /** The Extend button. */
  readonly ref?: Ref<HTMLButtonElement>
  readonly onExtend: () => void
  readonly onDone: () => void
}

const ACTION = 'flex h-24 shrink-0 items-center gap-4 rounded-4 outline-hidden focus-visible:shadow-focus'

/** The bar once the timecap has run out: amber, with Extend and Done. */
export function TimeUpBar({ ref, onExtend, onDone }: TimeUpBarProps) {
  const start = useShortcutLabel('stint.start')
  const stop = useShortcutLabel('stint.stop')
  return (
    <div className="flex h-40 w-full items-center justify-between gap-8 rounded-12 border border-warning bg-warning px-10 text-13 font-medium text-foreground shadow-sm">
      <div className="flex min-w-0 items-center gap-8">
        <TimeUpDot className="bg-foreground" />
        <span className="shrink-0 tabular-nums">0:00</span>
        <span className="truncate">Time’s up</span>
      </div>
      <div className="flex shrink-0 items-center gap-10">
        <button ref={ref} type="button" aria-keyshortcuts={start.aria} onClick={onExtend} className={ACTION}>
          Extend
          <KeyChip keys={start.shown} className="text-foreground-secondary" />
        </button>
        <button type="button" aria-keyshortcuts={stop.aria} onClick={onDone} className={ACTION}>
          Done
          <KeyChip keys={stop.shown} className="text-foreground-secondary" />
        </button>
      </div>
    </div>
  )
}
