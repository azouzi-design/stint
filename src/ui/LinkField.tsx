import type { ReactNode } from 'react'
import { safeHref } from '@/lib/safe-href'
import { cn } from '@/lib/utils'

export type LinkFieldProps = {
  /** The link as typed. Shown as text; only a safe URL becomes an "Open link" link. */
  readonly href: string
  /** Leading 16 px link icon. */
  readonly icon?: ReactNode
  /** The trailing 16 px open icon. */
  readonly openIcon: ReactNode
  readonly className?: string
}

/** Shows a saved link with an open action. Editing the link is the calling popup's job. */
export function LinkField({ href, icon, openIcon, className }: LinkFieldProps) {
  const safe = safeHref(href)
  return (
    <div
      className={cn(
        'flex h-36 min-w-0 items-center gap-8 rounded-12 border border-border bg-subtle px-10 shadow-sm',
        className,
      )}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate text-13 text-foreground-tertiary" title={href}>
        {href}
      </span>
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
