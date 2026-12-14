import type { ComponentProps, ReactNode } from 'react'
import { toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { cn } from '@/lib/utils'
import { buttonVariants, iconTone, type ButtonSize, type ButtonVariant } from './button-variants'

export type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-pressed' | 'aria-label' | 'children'> & {
  /** Required: an icon only button needs a name for screen readers. */
  readonly 'aria-label': string
  readonly icon: ReactNode
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  /** Sets `aria-keyshortcuts` only; no chip is shown. */
  readonly shortcut?: string
  readonly pressed?: boolean
}

/** The square, icon only button (36 or 40), same variants as Button. */
export function IconButton({
  icon,
  variant = 'outline',
  size = 'md',
  shortcut,
  pressed,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut === undefined ? undefined : toAriaKeyshortcuts(shortcut)}
      className={cn(buttonVariants({ variant, size, shape: 'square' }), iconTone(variant), className)}
      {...props}
    >
      <span aria-hidden className="flex size-16 items-center justify-center *:size-full">
        {icon}
      </span>
    </button>
  )
}
