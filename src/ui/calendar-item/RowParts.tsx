import { cn } from '@/lib/utils'
import { Bell2Icon } from '../icons/Bell2Icon'
import { RepeatIcon } from '../icons/RepeatIcon'
import { MetaChip } from '../MetaChip'
import { TaskCheckbox } from '../TaskCheckbox'
import type { CalendarTint } from './CalendarItem'
import { softTextClass } from './soft-text'

/** One chip at the right edge of a row. */
export type RowChip =
  | { readonly kind: 'repeat'; readonly letter: 'D' | 'W' | 'M' }
  | { readonly kind: 'percent'; readonly label: string }
  | { readonly kind: 'bell' }

function chip(entry: RowChip) {
  switch (entry.kind) {
    case 'repeat':
      return (
        <MetaChip key={entry.kind} icon={<RepeatIcon size={12} />}>
          {entry.letter}
        </MetaChip>
      )
    case 'percent':
      return <MetaChip key={entry.kind}>{entry.label}</MetaChip>
    case 'bell':
      return <MetaChip key={entry.kind} icon={<Bell2Icon size={12} />} />
    default: {
      const unreachable: never = entry
      return unreachable
    }
  }
}

/** What sits at the right of a row: its chips, or a reminder's time. */
export function RowTrailing({
  chips,
  timeLabel,
  tint,
}: {
  readonly chips: readonly RowChip[]
  readonly timeLabel: string | undefined
  readonly tint: CalendarTint
}) {
  return (
    <>
      {chips.length > 0 && <span className="-mr-2 flex gap-2">{chips.map(chip)}</span>}
      {timeLabel !== undefined && <span className={cn('text-12 tabular-nums', softTextClass(tint))}>{timeLabel}</span>}
    </>
  )
}

/**
 * A row's check mark on the grid. Pointer only (the popup is the keyboard way), and a press never moves focus, so
 * checking off selects nothing and leaves an open popup alone (`data-row-check`).
 */
export function RowCheckbox({
  checked,
  label,
  onCheckedChange,
}: {
  readonly checked: boolean
  readonly label: string
  readonly onCheckedChange: (checked: boolean) => void
}) {
  return (
    <TaskCheckbox
      data-row-check=""
      tabIndex={-1}
      aria-label={label}
      checked={checked}
      onCheckedChange={onCheckedChange}
      onPointerDown={(event) => event.preventDefault()}
    />
  )
}
