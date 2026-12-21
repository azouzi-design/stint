import type { ReactNode, Ref } from 'react'
import { useShortcutLabel } from '@/app'
import type { StintClock } from '@/data'
import { cn } from '@/lib/utils'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { PauseIcon } from '@/ui/icons/PauseIcon'
import { PlayIcon } from '@/ui/icons/PlayIcon'
import { StopIcon } from '@/ui/icons/StopIcon'
import { KeyChip, type KeyChipTone } from '@/ui/KeyChip'
import { StintMark } from '@/ui/StintMark'
import { LiveTime } from './LiveTime'

type BarButtonProps = {
  readonly ref?: Ref<HTMLButtonElement>
  readonly label: string
  readonly shortcut: { readonly shown: string; readonly aria: string }
  readonly tone: KeyChipTone
  readonly icon: ReactNode
  readonly onClick: () => void
}

function BarButton({ ref, label, shortcut, tone, icon, onClick }: BarButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-keyshortcuts={shortcut.aria}
      onClick={onClick}
      className="flex h-24 shrink-0 items-center gap-4 rounded-4 outline-hidden focus-visible:shadow-focus"
    >
      <span aria-hidden className={cn('flex size-16 *:size-full', tone === 'dark' ? 'text-ring' : 'text-foreground-tertiary')}>
        {icon}
      </span>
      <KeyChip keys={shortcut.shown} tone={tone} />
    </button>
  )
}

export type LiveBarProps = {
  /** The pause or play button. */
  readonly ref?: Ref<HTMLButtonElement>
  readonly clock: StintClock
  readonly now: Date
  /** True while stopping would throw the Stint away: the stop button reads as Discard. */
  readonly discardable: boolean
  readonly onToggle: () => void
  readonly onStop: () => void
}

/** The bar while a Stint runs (black) or is paused (gray): the time, pause or play, and stop or discard. */
export function LiveBar({ ref, clock, now, discardable, onToggle, onStop }: LiveBarProps) {
  const pause = useShortcutLabel('stint.pause')
  const stop = useShortcutLabel('stint.stop')
  const paused = clock.pausedAt !== null
  const tone = paused ? 'light' : 'dark'
  return (
    <div
      className={cn(
        'flex h-40 w-full items-center justify-between gap-8 rounded-12 border px-10 text-13 font-medium shadow-sm',
        paused ? 'border-border bg-card' : 'border-inverse-border bg-inverse text-inverse-foreground',
      )}
    >
      <div className="flex min-w-0 items-center gap-8">
        <StintMark size={20} className={cn('shrink-0', paused && 'text-icon')} />
        <span className={cn('flex min-w-0 gap-4', paused && 'text-foreground-tertiary')}>
          <LiveTime clock={clock} now={now} />
          {paused && <span className="truncate">(paused)</span>}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-10">
        <BarButton
          ref={ref}
          label={paused ? 'Resume' : 'Pause'}
          shortcut={pause}
          tone={tone}
          icon={paused ? <PlayIcon filled /> : <PauseIcon filled />}
          onClick={onToggle}
        />
        <BarButton
          label={discardable ? 'Discard' : 'Stop'}
          shortcut={stop}
          tone={tone}
          icon={discardable ? <CrossLargeIcon /> : <StopIcon filled />}
          onClick={onStop}
        />
      </div>
    </div>
  )
}
