import { toPercent } from '@/lib/percent'
import { cn } from '@/lib/utils'

export type ProgressBarProps = {
  /** 0 to 100; values outside are clamped. */
  readonly value: number
  /** Required: says what is progressing. */
  readonly 'aria-label': string
  /** Shows the rounded percent on the right. */
  readonly showLabel?: boolean
  readonly className?: string
}

/** A 4 tall progress track with an optional percent label. */
export function ProgressBar({ value, 'aria-label': ariaLabel, showLabel = false, className }: ProgressBarProps) {
  const percent = toPercent(value)
  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('flex min-w-0 items-center gap-2', className)}
    >
      <div className="h-4 min-w-0 flex-1 overflow-hidden rounded-4 bg-input">
        <div className="h-full rounded-4 bg-foreground-secondary" style={{ width: `${percent}%` }} />
      </div>
      {showLabel && (
        <span aria-hidden className="w-40 shrink-0 text-right text-13 font-medium">
          {percent}%
        </span>
      )}
    </div>
  )
}
