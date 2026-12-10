import { RadioGroup } from 'radix-ui'
import { toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { cn } from '@/lib/utils'
import type { ButtonSize } from './button-variants'
import { KeyChip } from './KeyChip'

export type SegmentedItem<T extends string> = {
  readonly value: T
  readonly label: string
  readonly shortcut?: string
}

export type SegmentedControlProps<T extends string> = {
  readonly value: T
  readonly onValueChange: (value: T) => void
  readonly items: ReadonlyArray<SegmentedItem<T>>
  readonly size?: ButtonSize
  /** Required: names the group for screen readers. */
  readonly 'aria-label': string
  readonly className?: string
}

/** Joined segments, exactly one selected. Arrow keys move to and select the next one (Radix RadioGroup). */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  items,
  size = 'md',
  'aria-label': ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  const select = (next: string) => {
    const match = items.find((item) => item.value === next)
    if (match !== undefined) onValueChange(match.value)
  }
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={select}
      orientation="horizontal"
      loop
      aria-label={ariaLabel}
      className={cn('flex min-w-0', className)}
    >
      {items.map((item) => (
        <RadioGroup.Item
          key={item.value}
          value={item.value}
          aria-keyshortcuts={item.shortcut === undefined ? undefined : toAriaKeyshortcuts(item.shortcut)}
          className={cn(
            'relative flex min-w-0 flex-1 items-center justify-center gap-8 border border-border bg-muted px-10',
            'text-13 font-medium text-icon transition-colors duration-100 outline-hidden select-none',
            'not-first:-ms-1 first:rounded-s-12 last:rounded-e-12',
            'aria-checked:bg-background aria-checked:text-foreground',
            'focus-visible:z-10 focus-visible:shadow-focus',
            size === 'md' ? 'h-36' : 'h-40',
          )}
        >
          <span className="truncate">{item.label}</span>
          {item.shortcut !== undefined && <KeyChip keys={item.shortcut} />}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
