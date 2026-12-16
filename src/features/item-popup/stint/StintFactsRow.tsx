import type { ReactNode } from 'react'
import type { StintItem } from '@/data'
import type { StintFacts } from '@/lib/calendar-item'
import { formatLength } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { ClockIcon } from '@/ui/icons/ClockIcon'
import { HourglassIcon } from '@/ui/icons/HourglassIcon'
import { SquareCheckIcon } from '@/ui/icons/SquareCheckIcon'
import { Ratio } from '@/ui/Ratio'
import { stintRangeLabel } from './labels'

/** One read only fact: the icon and value are drawn, `spoken` is what a screen reader hears. */
function Cell({
  icon,
  spoken,
  children,
  className,
}: {
  readonly icon: ReactNode
  readonly spoken: string
  readonly children: ReactNode
  readonly className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-36 min-w-0 items-center justify-center rounded-12 border border-border bg-background px-10 text-13 font-medium shadow-sm',
        className,
      )}
    >
      <span className="sr-only">{spoken}</span>
      <span aria-hidden className="flex items-center gap-8 whitespace-nowrap">
        <span className="flex size-16 shrink-0 text-foreground-secondary *:size-full">{icon}</span>
        {children}
      </span>
    </div>
  )
}

/** The popup's bottom row: focused time, task count and time range, with `0m` and `0/0` when there is nothing. */
export function StintFactsRow({ stint, facts }: { readonly stint: StintItem; readonly facts: StintFacts }) {
  const focused = facts.focusedLabel ?? formatLength(0)
  const range = stintRangeLabel(stint)
  return (
    <div className="flex shrink-0 gap-6">
      <Cell
        icon={<HourglassIcon filled />}
        spoken={`Focused ${facts.focusedSpoken?.replace(/ focused$/, '') ?? focused}`}
        className="flex-1"
      >
        <Ratio value={focused} />
      </Cell>
      <Cell icon={<SquareCheckIcon />} spoken={facts.tasksSpoken ?? '0 of 0 tasks done'} className="flex-1">
        <Ratio value={facts.tasksLabel ?? '0/0'} />
      </Cell>
      {/* The range is the long one, so it takes what it needs and the other two share the rest. */}
      <Cell icon={<ClockIcon />} spoken={range.spoken} className="shrink-0">
        {range.label}
      </Cell>
    </div>
  )
}
