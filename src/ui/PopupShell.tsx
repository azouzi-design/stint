import { useId, useRef, type ReactNode } from 'react'
import { Popover } from 'radix-ui'
import { FIELD_SELECTOR } from '@/lib/focus'
import { cn } from '@/lib/utils'
import { IconButton } from './IconButton'


type PopupShellBaseProps = {
  readonly open: boolean
  /** The only close callback: Esc, outside click and the close button all call it with `false`. */
  readonly onOpenChange: (open: boolean) => void
  /** The button that opens the popup; focus returns to it on close. */
  readonly trigger?: ReactNode
  /** An element to position against (a grid item) when there is no trigger; focus returns to it on close. */
  readonly anchor?: ReactNode
  readonly title: string
  /** `calendar` is the date range panel's 298 (Figma `2615:14324`). */
  readonly width?: 'sm' | 'md' | 'calendar'
  readonly children?: ReactNode
  readonly side?: 'top' | 'right' | 'bottom' | 'left'
  readonly align?: 'start' | 'center' | 'end'
  /** A selector for what takes focus on open, when it is not a field (`FIELD_SELECTOR`); falls back to the close button. */
  readonly initialFocus?: string
  /** A selector inside the anchor: a press on a match does not dismiss, so that control can toggle the popup itself. */
  readonly keepOpenOn?: string
}

type PopupShellHeaderProps =
  | {
      /** The visible header row (default): icon, title, actions and close. */
      readonly header?: 'shown'
      /** 18 px item type icon. */
      readonly icon: ReactNode
      /** Header buttons before the close button (heart, `⋯`), from the caller. */
      readonly actions?: ReactNode
      /** The close icon, until the icon set lands (feature 7). */
      readonly closeIcon: ReactNode
    }
  | {
      /** No header row: the title only names the popup for screen readers, and Esc, `C` or a click outside close it. */
      readonly header: 'hidden'
      readonly icon?: never
      readonly actions?: never
      readonly closeIcon?: never
    }

export type PopupShellProps = PopupShellBaseProps & PopupShellHeaderProps

const WIDTH = { sm: 'w-popup-sm', md: 'w-popup-md', calendar: 'w-popup-calendar' } as const

/** The v2 popup: a non modal dialog near its trigger or anchor, named by its title. */
export function PopupShell(props: PopupShellProps) {
  const {
    open,
    onOpenChange,
    trigger,
    anchor,
    title,
    width = 'md',
    children,
    side = 'right',
    align = 'start',
    initialFocus,
    keepOpenOn,
  } = props
  const titleId = useId()
  const contentRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  // Typed as a div by Radix; at runtime it is whatever element `anchor` renders.
  const anchorRef = useRef<HTMLDivElement>(null)

  const focusFirstField = (event: Event) => {
    event.preventDefault()
    const preferred = initialFocus === undefined ? null : contentRef.current?.querySelector<HTMLElement>(initialFocus)
    const field = preferred ?? contentRef.current?.querySelector<HTMLElement>(FIELD_SELECTOR)
    ;(field ?? closeRef.current ?? contentRef.current)?.focus()
  }

  const keepWhenOnToggle = (event: Event) => {
    const target = event.target instanceof Element ? event.target : null
    if (keepOpenOn === undefined || target === null) return
    const control = target.closest(keepOpenOn)
    if (control !== null && anchorRef.current?.contains(control) === true) event.preventDefault()
  }

  const returnFocus = (event: Event) => {
    if (trigger !== undefined) return
    event.preventDefault()
    // A menu opened by the same press that closed this popup already holds focus: leave it there.
    if (document.activeElement?.closest('[role="menu"]')) return
    anchorRef.current?.focus()
  }

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange} modal={false}>
      {trigger !== undefined && <Popover.Trigger asChild>{trigger}</Popover.Trigger>}
      {trigger === undefined && anchor !== undefined && (
        <Popover.Anchor asChild ref={anchorRef}>
          {anchor}
        </Popover.Anchor>
      )}
      <Popover.Portal>
        <Popover.Content
          ref={contentRef}
          aria-labelledby={titleId}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={8}
          onOpenAutoFocus={focusFirstField}
          onCloseAutoFocus={returnFocus}
          onPointerDownOutside={keepWhenOnToggle}
          onFocusOutside={keepWhenOnToggle}
          className={cn(
            'z-50 flex max-h-(--radix-popover-content-available-height) flex-col gap-6 overflow-hidden',
            'rounded-16 border border-border bg-background p-6 text-foreground shadow-overlay outline-hidden',
            'origin-(--radix-popover-content-transform-origin) state-open:animate-popup-in state-closed:animate-popup-out',
            WIDTH[width],
          )}
        >
          {props.header === 'hidden' ? (
            <h2 id={titleId} className="sr-only">
              {title}
            </h2>
          ) : (
            <div className="flex h-36 shrink-0 items-center gap-8">
              <div className="flex min-w-0 flex-1 items-center gap-8 pl-10">
                <span aria-hidden className="flex size-18 shrink-0 items-center justify-center text-icon *:size-full">
                  {props.icon}
                </span>
                <h2 id={titleId} className="truncate text-14 font-semibold">
                  {title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                {props.actions}
                <Popover.Close asChild>
                  <IconButton ref={closeRef} variant="ghost" aria-label="Close" icon={props.closeIcon} />
                </Popover.Close>
              </div>
            </div>
          )}
          {children !== undefined && (
            <div className="flex min-h-0 flex-col gap-6 overflow-y-auto">{children}</div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
