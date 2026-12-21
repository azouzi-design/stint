import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Popover } from 'radix-ui'
import { FIELD_SELECTOR } from '@/lib/focus'
import { cn } from '@/lib/utils'
import { IconButton } from './IconButton'


/** Why the popup asked to close. */
export type PopupCloseReason = 'escape' | 'close-button' | 'outside'

type PopupShellBaseProps = {
  readonly open: boolean
  /** The only close callback: Esc, outside click and the close button all call it with `false` and why. */
  readonly onOpenChange: (open: boolean, reason?: PopupCloseReason) => void
  /**
   * The element to sit beside when it is owned elsewhere (a grid item). Looked up at every position update, so it
   * follows moves and scrolling; the popup hides while that element is scrolled out of its area.
   */
  readonly getAnchor?: () => HTMLElement | null
  /** An item id: a press or focus on `[data-item="<id>"]` does not dismiss. */
  readonly keepOpenOnItem?: string
  /** Where focus goes on close; null leaves focus alone. Replaces the trigger and anchor focus return. */
  readonly returnFocus?: () => HTMLElement | null
  /** Called when a pointer press outside is about to close the popup. */
  readonly onPressOutside?: () => void
  /** A control shown in place of the header title (an editable field); the title still names the popup. */
  readonly titleField?: ReactNode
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
  /** A selector anywhere on the page whose matches are neither a press outside nor a focus outside. */
  readonly ignoreOutside?: string
}

type PopupShellHeaderProps =
  | {
      /** The visible header row (default): icon, title, actions and close. */
      readonly header?: 'shown'
      /** 18 px item type icon. */
      readonly icon: ReactNode
      /** Overrides the icon's size or color. */
      readonly iconClassName?: string
      /** A control shown where the icon goes (a routine's checkbox); `icon` is then unused. */
      readonly iconControl?: ReactNode
      /** Header buttons before the close button (heart, `⋯`), from the caller. */
      readonly actions?: ReactNode
      /** The close icon, until the icon set lands (feature 7). */
      readonly closeIcon: ReactNode
    }
  | {
      /** No header row: the title only names the popup for screen readers, and Esc, `C` or a click outside close it. */
      readonly header: 'hidden'
      readonly icon?: never
      readonly iconClassName?: never
      readonly iconControl?: never
      readonly actions?: never
      readonly closeIcon?: never
    }

export type PopupShellProps = PopupShellBaseProps & PopupShellHeaderProps

type Measurable = { readonly contextElement: Element | undefined; getBoundingClientRect: () => DOMRect }

/** A stand in anchor that reads the live element at each position update, keeping the last place when it is gone. */
function useVirtualAnchor(getAnchor: (() => HTMLElement | null) | undefined) {
  const latest = useRef(getAnchor)
  useLayoutEffect(() => {
    latest.current = getAnchor
  })
  const virtualRef = useRef<Measurable>(null as unknown as Measurable)
  const [anchor] = useState(() => {
    let last = new DOMRect()
    return {
      get contextElement() {
        return latest.current?.() ?? undefined
      },
      getBoundingClientRect() {
        last = latest.current?.()?.getBoundingClientRect() ?? last
        return last
      },
    }
  })
  useLayoutEffect(() => {
    virtualRef.current = anchor
  }, [anchor])
  return virtualRef
}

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
    ignoreOutside,
    getAnchor,
    keepOpenOnItem,
    returnFocus,
    onPressOutside,
    titleField,
  } = props
  const titleId = useId()
  const contentRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  // Typed as a div by Radix; at runtime it is whatever element `anchor` renders.
  const anchorRef = useRef<HTMLDivElement>(null)
  const reason = useRef<PopupCloseReason>('outside')
  const virtualRef = useVirtualAnchor(getAnchor)

  const focusFirstField = (event: Event) => {
    event.preventDefault()
    const preferred = initialFocus === undefined ? null : contentRef.current?.querySelector<HTMLElement>(initialFocus)
    const field = preferred ?? contentRef.current?.querySelector<HTMLElement>(FIELD_SELECTOR)
    const target = field ?? closeRef.current ?? contentRef.current
    target?.focus({ preventScroll: true })
    // A title field starts with the caret after its text, ready to add to it.
    const isTextField = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
    if ((titleField !== undefined || preferred != null) && isTextField) {
      target.setSelectionRange(target.value.length, target.value.length)
    }
  }

  const keepsOpen = (event: Event): boolean => {
    const target = event.target instanceof Element ? event.target : null
    if (target === null) return false
    // A modal screen over the popup (time's up) is not a click away from it: the popup waits behind.
    if (target.closest('[data-modal-screen]') !== null) return true
    if (ignoreOutside !== undefined && target.closest(ignoreOutside) !== null) return true
    if (keepOpenOnItem !== undefined && target.closest(`[data-item="${CSS.escape(keepOpenOnItem)}"]`) !== null) return true
    if (keepOpenOn === undefined) return false
    const control = target.closest(keepOpenOn)
    return control !== null && anchorRef.current?.contains(control) === true
  }

  const handleOutside = (event: Event, pressed: boolean) => {
    if (keepsOpen(event)) {
      event.preventDefault()
      return
    }
    reason.current = 'outside'
    if (pressed) onPressOutside?.()
  }

  const handleCloseAutoFocus = (event: Event) => {
    if (returnFocus !== undefined) {
      event.preventDefault()
      returnFocus()?.focus({ preventScroll: true })
      return
    }
    if (trigger !== undefined) return
    event.preventDefault()
    // A menu or another popup opened by the same press that closed this one already holds focus: leave it there.
    const holder = document.activeElement?.closest('[role="menu"], [role="dialog"]')
    if (holder != null && holder !== contentRef.current) return
    anchorRef.current?.focus()
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : onOpenChange(false, reason.current))}
      modal={false}
    >
      {trigger !== undefined && <Popover.Trigger asChild>{trigger}</Popover.Trigger>}
      {trigger === undefined && anchor !== undefined && (
        <Popover.Anchor asChild ref={anchorRef}>
          {anchor}
        </Popover.Anchor>
      )}
      {trigger === undefined && anchor === undefined && getAnchor !== undefined && (
        <Popover.Anchor virtualRef={virtualRef} />
      )}
      <Popover.Portal>
        <Popover.Content
          ref={contentRef}
          aria-labelledby={titleId}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={8}
          updatePositionStrategy={getAnchor === undefined ? 'optimized' : 'always'}
          hideWhenDetached={getAnchor !== undefined && open}
          onOpenAutoFocus={focusFirstField}
          onCloseAutoFocus={handleCloseAutoFocus}
          onEscapeKeyDown={() => {
            reason.current = 'escape'
          }}
          onPointerDownOutside={(event) => handleOutside(event, true)}
          onFocusOutside={(event) => handleOutside(event, false)}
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
                {props.iconControl ?? (
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-18 shrink-0 items-center justify-center text-foreground-secondary *:size-full',
                      props.iconClassName,
                    )}
                  >
                    {props.icon}
                  </span>
                )}
                <h2 id={titleId} className={titleField === undefined ? 'truncate text-14 font-semibold' : 'sr-only'}>
                  {title}
                </h2>
                {titleField}
              </div>
              <div className="flex shrink-0 items-center gap-4">
                {props.actions}
                <Popover.Close asChild>
                  <IconButton
                    ref={closeRef}
                    aria-label="Close"
                    className="text-foreground-secondary"
                    icon={props.closeIcon}
                    onClick={() => {
                      reason.current = 'close-button'
                    }}
                  />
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
