import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A field needs a name: its own `aria-label`, a labelling element, or an `id` a `<label htmlFor>` points at. */
type FieldLabel = { readonly 'aria-label': string } | { readonly 'aria-labelledby': string } | { readonly id: string }

const isInvalid = (value: unknown): boolean => value === true || value === 'true'

const fieldSurface = 'rounded-12 border bg-background text-13 font-normal text-foreground shadow-sm'

export type TextFieldProps = Omit<ComponentProps<'input'>, 'className'> &
  FieldLabel & {
    /** Leading 16 px icon. */
    readonly icon?: ReactNode
    readonly className?: string
  }

/** One line text input, 36 tall, with an optional leading icon. */
export function TextField({ icon, className, 'aria-invalid': ariaInvalid, ...props }: TextFieldProps) {
  return (
    <div
      className={cn(
        'flex h-36 min-w-0 items-center gap-8 px-10 focus-within:shadow-focus',
        fieldSurface,
        isInvalid(ariaInvalid) ? 'border-destructive' : 'border-border',
        props.readOnly === true && 'bg-subtle shadow-none',
        props.disabled === true && 'opacity-50',
        className,
      )}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <input
        className="h-full min-w-0 flex-1 truncate bg-transparent outline-hidden placeholder:text-icon disabled:cursor-not-allowed"
        aria-invalid={ariaInvalid}
        {...props}
      />
    </div>
  )
}

export type TextAreaProps = ComponentProps<'textarea'> & FieldLabel

/** Multi line text, at least 64 tall, grows with its content up to the caller's `max-h`, then scrolls. */
export function TextArea({ className, ...props }: TextAreaProps) {
  return (
    <textarea
      className={cn(
        'field-sizing-content min-h-64 w-full min-w-0 resize-none overflow-y-auto p-10 outline-hidden',
        fieldSurface,
        'border-border placeholder:text-icon focus-visible:shadow-focus',
        'aria-invalid:border-destructive read-only:bg-subtle read-only:shadow-none',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
