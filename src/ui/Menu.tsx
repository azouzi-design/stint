import type { ComponentProps, PointerEvent, ReactNode } from 'react'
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

const rowClass = [
  'flex h-24 cursor-default items-center gap-4 rounded-8 px-6 text-12 font-normal outline-hidden select-none',
  'data-highlighted:bg-muted data-disabled:opacity-50',
]

export type MenuItemProps = Omit<ComponentProps<typeof DropdownMenu.Item>, 'children'> & {
  /** 14 px icon. */
  readonly icon?: ReactNode
  readonly children: ReactNode
  /** Shortcut shown in a trailing KeyChip and exposed through `aria-keyshortcuts`. */
  readonly shortcut?: string
}

/**
 * Radix moves focus on pointer move and leave, even in a menu that is fading out. That would take focus from
 * whatever the chosen row just opened, so a closing menu's rows skip it.
 */
function ignoreWhileClosing(event: PointerEvent<HTMLElement>): void {
  if (event.currentTarget.closest('[role="menu"]')?.getAttribute('data-state') === 'closed') event.preventDefault()
}

/** A menu row, 24 tall; highlighted on hover or arrow keys. */
export function MenuItem({ icon, children, shortcut, className, ...props }: MenuItemProps) {
  return (
    <DropdownMenu.Item
      aria-keyshortcuts={shortcut === undefined ? undefined : toAriaKeyshortcuts(shortcut)}
      className={cn(rowClass, className)}
      onPointerMove={ignoreWhileClosing}
      onPointerLeave={ignoreWhileClosing}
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

/** Rows where exactly one is checked. */
export function MenuRadioGroup(props: ComponentProps<typeof DropdownMenu.RadioGroup>) {
  return <DropdownMenu.RadioGroup {...props} />
}

export type MenuRadioItemProps = ComponentProps<typeof DropdownMenu.RadioItem> & {
  /** 14 px leading mark, such as a project color dot. */
  readonly icon?: ReactNode
  /** The 14 px check, shown on the checked row. */
  readonly checkIcon: ReactNode
}

/** A menu row that can be checked, inside a `MenuRadioGroup`. */
export function MenuRadioItem({ icon, checkIcon, children, className, ...props }: MenuRadioItemProps) {
  return (
    <DropdownMenu.RadioItem
      className={cn(rowClass, className)}
      onPointerMove={ignoreWhileClosing}
      onPointerLeave={ignoreWhileClosing}
      {...props}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span aria-hidden className="ml-8 flex size-14 shrink-0 items-center justify-center text-icon">
        <DropdownMenu.ItemIndicator className="flex size-full items-center justify-center *:size-full">
          {checkIcon}
        </DropdownMenu.ItemIndicator>
      </span>
    </DropdownMenu.RadioItem>
  )
}

export type MenuCheckboxItemProps = ComponentProps<typeof DropdownMenu.CheckboxItem> & {
  /** 14 px leading icon. */
  readonly icon?: ReactNode
  /** The 14 px check, shown while checked. */
  readonly checkIcon: ReactNode
}

/** A menu row that turns something on and off. */
export function MenuCheckboxItem({ icon, checkIcon, children, className, ...props }: MenuCheckboxItemProps) {
  return (
    <DropdownMenu.CheckboxItem
      className={cn(rowClass, className)}
      onPointerMove={ignoreWhileClosing}
      onPointerLeave={ignoreWhileClosing}
      {...props}
    >
      {icon !== undefined && (
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center text-icon *:size-full">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span aria-hidden className="ml-8 flex size-14 shrink-0 items-center justify-center text-icon">
        <DropdownMenu.ItemIndicator className="flex size-full items-center justify-center *:size-full">
          {checkIcon}
        </DropdownMenu.ItemIndicator>
      </span>
    </DropdownMenu.CheckboxItem>
  )
}

/** A hairline between groups of items. */
export function MenuSeparator({ className, ...props }: ComponentProps<typeof DropdownMenu.Separator>) {
  return <DropdownMenu.Separator className={cn('mx-4 h-1 bg-border', className)} {...props} />
}
