import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { ButtonVariant } from './button-variants'
import { IconButton } from './IconButton'
import { DotGrid1x3HorizontalIcon } from './icons/DotGrid1x3HorizontalIcon'
import { Menu, MenuContent, MenuTrigger } from './Menu'

export type MoreMenuProps = {
  readonly children: ReactNode
  readonly disabled?: boolean
  readonly className?: string
  readonly variant?: ButtonVariant
  /** Where focus goes once the menu closes; prevent the default to choose it yourself. */
  readonly onCloseAutoFocus?: ComponentProps<typeof MenuContent>['onCloseAutoFocus']
}

/** The `⋯` button of a popup or dialog header and its menu. */
export function MoreMenu({ children, disabled, className, variant, onCloseAutoFocus }: MoreMenuProps) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton
          variant={variant}
          aria-label="More actions"
          disabled={disabled}
          className={cn('text-foreground-secondary', className)}
          icon={<DotGrid1x3HorizontalIcon />}
        />
      </MenuTrigger>
      <MenuContent align="end" onCloseAutoFocus={onCloseAutoFocus}>
        {children}
      </MenuContent>
    </Menu>
  )
}
