import { cva } from 'class-variance-authority'

export type ButtonVariant = 'outline' | 'muted' | 'ghost' | 'inverse'
export type ButtonSize = 'md' | 'lg'

/** Shared look of Button and IconButton: the variant table in design.md. */
export const buttonVariants = cva(
  [
    'inline-flex min-w-0 items-center gap-8 rounded-12 text-13 font-medium',
    'transition-colors duration-100 outline-hidden select-none',
    'focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        outline: [
          'border border-border bg-background text-foreground shadow-sm',
          'not-disabled:hover:bg-border not-disabled:active:bg-border not-disabled:active:shadow-none',
          'aria-pressed:border-transparent aria-pressed:bg-muted aria-pressed:shadow-none',
          'not-disabled:aria-pressed:hover:bg-border',
        ],
        muted: 'border border-transparent bg-muted text-foreground not-disabled:hover:bg-border not-disabled:active:bg-border',
        ghost: [
          'border border-transparent bg-transparent text-foreground',
          'not-disabled:hover:bg-border not-disabled:active:bg-border',
          'aria-pressed:bg-muted not-disabled:aria-pressed:hover:bg-border',
        ],
        inverse: [
          'border border-inverse-border bg-inverse text-inverse-foreground',
          'not-disabled:hover:bg-inverse-hover not-disabled:active:bg-inverse-hover aria-pressed:bg-inverse-hover',
        ],
      },
      size: {
        md: 'h-36',
        lg: 'h-40',
      },
      shape: {
        text: 'px-10',
        square: 'shrink-0 justify-center px-0',
      },
    },
    compoundVariants: [
      { shape: 'square', size: 'md', className: 'w-36' },
      { shape: 'square', size: 'lg', className: 'w-40' },
    ],
    defaultVariants: { variant: 'outline', size: 'md', shape: 'text' },
  },
)

/** Icon color per variant: gray `icon` on light surfaces, white on inverse. */
export const iconTone = (variant: ButtonVariant): string => {
  switch (variant) {
    case 'outline':
    case 'muted':
    case 'ghost':
      return 'text-icon'
    case 'inverse':
      return 'text-inverse-foreground'
    default: {
      const unreachable: never = variant
      return unreachable
    }
  }
}
