import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { SquareCheckIcon } from './icons/SquareCheckIcon'
import { SquarePlaceholderIcon } from './icons/SquarePlaceholderIcon'

type Name = { readonly 'aria-label': string } | { readonly 'aria-labelledby': string }

export type TaskCheckboxProps = Omit<ComponentProps<'button'>, 'onChange' | 'children' | 'type'> &
  Name & {
    readonly checked: boolean
    readonly onCheckedChange: (checked: boolean) => void
  }

/** The check mark of a task: a 14 px icon in a 24 px target that takes no more room than the icon. */
export function TaskCheckbox({ checked, onCheckedChange, className, onClick, onKeyDown, ...props }: TaskCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        onCheckedChange(!checked)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        // A checkbox toggles with Space only; a button would take Enter too.
        if (event.key === 'Enter') event.preventDefault()
      }}
      className={cn(
        '-mx-5 flex size-24 shrink-0 items-center justify-center rounded-8 outline-hidden focus-visible:shadow-focus',
        checked ? 'text-foreground-tertiary' : 'text-icon',
        className,
      )}
    >
      {checked ? <SquareCheckIcon size={14} filled /> : <SquarePlaceholderIcon size={14} />}
    </button>
  )
}
