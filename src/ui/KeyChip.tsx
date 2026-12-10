import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const keyChip = cva(
  'inline-flex h-16 min-w-16 shrink-0 items-center justify-center rounded-4 text-12 font-medium select-none',
  {
    variants: {
      tone: {
        light: 'bg-input text-icon',
        dark: 'bg-inverse-border text-input',
      },
    },
    defaultVariants: { tone: 'light' },
  },
)

export type KeyChipTone = 'light' | 'dark'

export type KeyChipProps = {
  /** The shortcut as shown, with Mac symbols: `C`, `⌘+P`. */
  readonly keys: string
  readonly tone?: KeyChipTone
  readonly className?: string
}

/** Shows a keyboard shortcut. Hidden from screen readers: the control it labels carries `aria-keyshortcuts`. */
export function KeyChip({ keys, tone = 'light', className }: KeyChipProps) {
  return (
    <kbd aria-hidden className={cn(keyChip({ tone }), Array.from(keys).length > 1 && 'px-4', className)}>
      {keys}
    </kbd>
  )
}
