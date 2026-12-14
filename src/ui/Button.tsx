import type { ComponentProps, ReactNode } from 'react'
import { Slot } from 'radix-ui'
import { toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { cn } from '@/lib/utils'
import { buttonVariants, iconTone, type ButtonSize, type ButtonVariant } from './button-variants'
import { KeyChip } from './KeyChip'

export type ButtonProps = Omit<ComponentProps<'button'>, 'aria-pressed'> & {
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  /** Leading icon, 16 px, colored by the variant. */
  readonly icon?: ReactNode
  /** Shortcut shown in a trailing KeyChip and exposed through `aria-keyshortcuts`. */
  readonly shortcut?: string
  /** Makes it a toggle; `true` shows the toggled on fill. */
  readonly pressed?: boolean
  /** Renders the single child (a link, say) with the button's look. */
  readonly asChild?: boolean
}

/** The text button: outline (default), muted, ghost or inverse, at 36 or 40 tall. */
export function Button({
  variant = 'outline',
  size = 'md',
  icon,
  shortcut,
  pressed,
  asChild = false,
  className,
  children,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      type={asChild ? undefined : (type ?? 'button')}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut === undefined ? undefined : toAriaKeyshortcuts(shortcut)}
      className={cn(buttonVariants({ variant, size, shape: 'text' }), className)}
      {...props}
    >
      {icon !== undefined && (
        <span className={cn('flex size-16 shrink-0 items-center justify-center *:size-full', iconTone(variant))}>
          {icon}
        </span>
      )}
      {asChild ? (
        <Slot.Slottable>{children}</Slot.Slottable>
      ) : (
        <span className="min-w-0 flex-1 truncate text-left">{children}</span>
      )}
      {shortcut !== undefined && <KeyChip keys={shortcut} tone={variant === 'inverse' ? 'dark' : 'light'} />}
    </Comp>
  )
}
