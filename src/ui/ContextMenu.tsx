import type { ComponentProps, ReactNode } from 'react'
import { ContextMenu as RadixContextMenu } from 'radix-ui'
import { toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { cn } from '@/lib/utils'
import { KeyChip } from './KeyChip'

/** The right click menu root (Radix ContextMenu), in the look of `Menu`. */
export function ContextMenu(props: ComponentProps<typeof RadixContextMenu.Root>) {
  return <RadixContextMenu.Root {...props} />
}

/** The area a right click opens the menu on; pass your element with `asChild`. */
export function ContextMenuTrigger(props: ComponentProps<typeof RadixContextMenu.Trigger>) {
  return <RadixContextMenu.Trigger {...props} />
}

/** The menu surface: the same as `MenuContent`. */
export function ContextMenuContent({ className, collisionPadding = 8, ...props }: ComponentProps<typeof RadixContextMenu.Content>) {
  return (
    <RadixContextMenu.Portal>
      <RadixContextMenu.Content
        collisionPadding={collisionPadding}
        className={cn(
          'z-50 flex min-w-112 flex-col gap-2 rounded-16 border border-border bg-background p-4 text-foreground shadow-overlay outline-hidden',
          'origin-(--radix-context-menu-content-transform-origin) state-open:animate-popup-in state-closed:animate-popup-out',
          className,
        )}
        {...props}
      />
    </RadixContextMenu.Portal>
  )
}

export type ContextMenuItemProps = Omit<ComponentProps<typeof RadixContextMenu.Item>, 'children'> & {
  /** 14 px icon. */
  readonly icon?: ReactNode
  readonly children: ReactNode
  /** Shortcut shown in a trailing KeyChip and exposed through `aria-keyshortcuts`. */
  readonly shortcut?: string
  /** The shortcut as the platform writes it in the chip; defaults to `shortcut`. */
  readonly shownShortcut?: string
}

/** A menu row, 24 tall; highlighted on hover or arrow keys. */
export function ContextMenuItem({ icon, children, shortcut, shownShortcut, className, ...props }: ContextMenuItemProps) {
  return (
    <RadixContextMenu.Item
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
      {(shownShortcut ?? shortcut) !== undefined && <KeyChip keys={shownShortcut ?? shortcut ?? ''} className="ml-8" />}
    </RadixContextMenu.Item>
  )
}

/** A hairline between groups of items. */
export function ContextMenuSeparator({ className, ...props }: ComponentProps<typeof RadixContextMenu.Separator>) {
  return <RadixContextMenu.Separator className={cn('mx-4 h-1 bg-border', className)} {...props} />
}
