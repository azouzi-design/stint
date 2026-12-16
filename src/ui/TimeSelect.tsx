import type { ReactNode } from 'react'
import { Select } from 'radix-ui'
import { formatMinutes, type Minutes } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { buttonVariants, iconTone } from './button-variants'

export type TimeOption = {
  readonly value: Minutes
  /** The text in the list; the closed control always shows just the time. */
  readonly label: string
}

export type TimeSelectProps = {
  readonly value: Minutes
  readonly options: readonly TimeOption[]
  readonly onChange: (value: Minutes) => void
  readonly 'aria-label': string
  /** Leading 16 px clock icon. */
  readonly icon: ReactNode
  /** Trailing 16 px chevron, left out where the design has none. */
  readonly chevron?: ReactNode
  /** The 14 px check on the selected row. */
  readonly checkIcon: ReactNode
  readonly className?: string
}

const iconSlot = cn('flex size-16 shrink-0 items-center justify-center *:size-full', iconTone('outline'))

/** A time of day picked from a list; the selected time is in view when it opens. */
export function TimeSelect({ value, options, onChange, icon, chevron, checkIcon, className, ...props }: TimeSelectProps) {
  return (
    <Select.Root value={String(value)} onValueChange={(next) => onChange(Number(next))}>
      <Select.Trigger
        aria-label={props['aria-label']}
        className={cn(buttonVariants({ variant: 'outline', size: 'md', shape: 'text' }), 'justify-between', className)}
      >
        <span aria-hidden className={iconSlot}>
          {icon}
        </span>
        <span className="min-w-0 flex-1 truncate text-left tabular-nums">
          <Select.Value>{formatMinutes(value)}</Select.Value>
        </span>
        {chevron !== undefined && <Select.Icon className={iconSlot}>{chevron}</Select.Icon>}
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className={cn(
            'z-50 flex min-w-(--radix-select-trigger-width) flex-col overflow-hidden rounded-16 border border-border',
            'max-h-(--radix-select-content-available-height)',
            'bg-background p-4 text-foreground shadow-overlay outline-hidden state-open:animate-popup-in',
          )}
        >
          <Select.Viewport className="max-h-240">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={String(option.value)}
                textValue={formatMinutes(option.value)}
                className={cn(
                  'flex h-24 shrink-0 cursor-default items-center gap-8 rounded-8 px-6 text-12 font-normal tabular-nums',
                  'outline-hidden select-none data-highlighted:bg-muted',
                )}
              >
                <span className="min-w-0 flex-1 truncate">
                  <Select.ItemText>{option.label}</Select.ItemText>
                </span>
                <span aria-hidden className="flex size-14 shrink-0 items-center justify-center text-icon">
                  <Select.ItemIndicator className="flex size-full items-center justify-center *:size-full">
                    {checkIcon}
                  </Select.ItemIndicator>
                </span>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
