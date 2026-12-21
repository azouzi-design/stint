import { useState, type ReactNode } from 'react'
import { safeHref } from '@/lib/safe-href'
import { cn } from '@/lib/utils'

export type LinkFieldProps = {
  /** The saved link. Only a safe URL gets an "Open link" action. */
  readonly value: string
  /** Every keystroke, as typed; the caller saves it trimmed. */
  readonly onChange: (value: string) => void
  readonly 'aria-label': string
  readonly placeholder?: string
  /** Leading 16 px link icon. */
  readonly icon?: ReactNode
  /** The trailing 16 px open icon. */
  readonly openIcon: ReactNode
  readonly className?: string
}

/** An editable link with an open action. */
export function LinkField({ value, onChange, placeholder, icon, openIcon, className, ...props }: LinkFieldProps) {
  // The text keeps what was typed (spaces included) while the saved value stays trimmed.
  const [text, setText] = useState({ saved: value, typed: value })
  if (text.saved !== value) setText({ saved: value, typed: text.typed.trim() === value ? text.typed : value })
  const safe = safeHref(value)
  return (
    <div
      className={cn(
        'flex h-36 shrink-0 min-w-0 items-center gap-8 rounded-12 border border-border bg-subtle px-10 shadow-sm',
        'focus-within:shadow-focus',
        className,
      )}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <input
        type="text"
        inputMode="url"
        spellCheck={false}
        autoComplete="off"
        aria-label={props['aria-label']}
        placeholder={placeholder}
        value={text.typed}
        onChange={(event) => {
          setText({ saved: value, typed: event.target.value })
          onChange(event.target.value)
        }}
        className="h-full min-w-0 flex-1 truncate bg-transparent text-13 text-foreground-tertiary outline-hidden placeholder:text-icon"
      />
      {safe !== undefined && (
        <a
          href={safe}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open link"
          className={cn(
            'flex size-16 shrink-0 items-center justify-center rounded-4 text-icon *:size-full',
            'outline-hidden hover:text-foreground focus-visible:shadow-focus',
          )}
        >
          {openIcon}
        </a>
      )}
    </div>
  )
}
