import type { ComponentProps, ReactNode } from 'react'
import { DropdownMenu } from 'radix-ui'
import { toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { cn } from '@/lib/utils'
import { KeyChip } from './KeyChip'

/** The menu root (Radix DropdownMenu). Non modal by default, like PopupShell: the page behind stays readable. */
export function Menu({ modal = false, ...props }: ComponentProps<typeof DropdownMenu.Root>) {
  return <DropdownMenu.Root modal={modal} {...props} />
}

/** The button that opens the menu; pass your Button with `asChild`. */
export function MenuTrigger(props: ComponentProps<typeof DropdownMenu.Trigger>) {
  return <DropdownMenu.Trigger {...props} />
}

export type MenuContentProps = ComponentProps<typeof DropdownMenu.Content>

/** The menu surface: 16 radius, overlay shadow, at least 112 wide. */
export function MenuContent({ className, sideOffset = 4, collisionPadding = 8, ...props }: MenuContentProps) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          'z-50 flex min-w-112 flex-col gap-2 rounded-16 border border-border bg-background p-4 text-foreground shadow-overlay outline-hidden',
          'origin-(--radix-dropdown-menu-content-transform-origin) state-open:animate-popup-in state-closed:animate-popup-out',
          className,
        )}
        {...props}
      />
    </DropdownMenu.Portal>
  )
}

export type MenuItemProps = Omit<ComponentProps<typeof DropdownMenu.Item>, 'children'> & {
  /** 14 px icon. */
  readonly icon?: ReactNode
  readonly children: ReactNode
  /** Shortcut shown in a trailing KeyChip and exposed through `aria-keyshortcuts`. */
  readonly shortcut?: string
}

/** A menu row, 24 tall; highlighted on hover or arrow keys. */
export function MenuItem({ icon, children, shortcut, className, ...props }: MenuItemProps) {
  return (
    <DropdownMenu.Item
      aria-keyshortcuts={shortcut === undefined ? undefined : toAriaKeyshortcuts(shortcut)}
      className={cn(
        'flex h-24 cursor-default items-center gap-4 rounded-8 px-6 text-12 font-normal outline-hidden select-none',
        'data-highlighted:bg-muted data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut !== undefined && <KeyChip keys={shortcut} className="ml-8" />}
    </DropdownMenu.Item>
  )
}

/** A hairline between groups of items. */
export function MenuSeparator({ className, ...props }: ComponentProps<typeof DropdownMenu.Separator>) {
  return <DropdownMenu.Separator className={cn('mx-4 h-1 bg-border', className)} {...props} />
}
