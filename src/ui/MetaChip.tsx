import type { ReactNode } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const metaChip = cva(
  'inline-flex h-20 shrink-0 items-center gap-2 rounded-4 border px-4 text-12 font-medium whitespace-nowrap',
  {
    variants: {
      tone: {
        default: 'border-border bg-background text-foreground',
        inverse: 'border-inverse-border bg-inverse-border text-inverse-foreground',
      },
    },
    defaultVariants: { tone: 'default' },
  },
)

export type MetaChipProps = {
  /** 12 px icon. */
  readonly icon?: ReactNode
  readonly children?: ReactNode
  /** `inverse` sits on a running Stint block. */
  readonly tone?: 'default' | 'inverse'
  readonly className?: string
}

/** The small grid chip: `1.33h`, `W`, `2/8`, `12%`. Never wraps. */
export function MetaChip({ icon, children, tone = 'default', className }: MetaChipProps) {
  return (
    <span className={cn(metaChip({ tone }), className)}>
      {icon !== undefined && (
        <span
          aria-hidden
          className={cn(
            'flex size-12 shrink-0 items-center justify-center *:size-full',
            tone === 'inverse' ? 'text-inverse-foreground' : 'text-icon',
          )}
        >
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}
