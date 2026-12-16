import { useCallback, useRef, type ReactNode } from 'react'
import { useScope, useShortcut, useShortcutLabel } from '@/app'
import { createItem, useStint, type CreatableType } from '@/data'
import type { CreateRequest, RevealTarget } from '@/lib/create-request'
import { Bell2Icon } from '@/ui/icons/Bell2Icon'
import { Calendar1Icon } from '@/ui/icons/Calendar1Icon'
import { SquareCheckIcon } from '@/ui/icons/SquareCheckIcon'
import { TextEditIcon } from '@/ui/icons/TextEditIcon'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/ui/Menu'
import { StintMark } from '@/ui/StintMark'
import { createMenuEntries, createMenuLabel, type CreateMenuEntry } from './entries'

export type CreateMenuProps = {
  /** The click that opened the menu; null when there is none. Kept while the menu closes so the exit animation runs. */
  readonly request: CreateRequest | null
  readonly open: boolean
  /** A row was picked and its item added: select and open it. */
  readonly onCreated: (target: RevealTarget) => void
  /** Asks to close (a pick, Escape, a click away). Safe to call more than once. */
  readonly onClose: () => void
  /** The menu has left the page (exit animation done). `picked` is false after Escape or a click away. */
  readonly onClosed: (picked: boolean) => void
}

function iconFor(type: CreatableType): ReactNode {
  switch (type) {
    case 'stint':
      return <StintMark />
    case 'task':
      return <SquareCheckIcon />
    case 'note':
      return <TextEditIcon />
    case 'event':
      return <Calendar1Icon />
    case 'reminder':
      return <Bell2Icon />
    default: {
      const unreachable: never = type
      return unreachable
    }
  }
}

/** Eats the `click` that ends a pointer press outside the menu, so a click away only closes it (AC-8). */
function swallowNextClick(): void {
  const swallow = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    disarm()
  }
  const disarm = () => {
    window.removeEventListener('click', swallow, true)
    window.removeEventListener('pointerdown', disarm, true)
  }
  window.addEventListener('click', swallow, true)
  // The next press starts a new gesture: stop waiting for this one's click.
  window.addEventListener('pointerdown', disarm, true)
}

function CreateMenuRow({
  entry,
  enabled,
  onPick,
}: {
  readonly entry: CreateMenuEntry
  readonly enabled: boolean
  readonly onPick: (type: CreatableType) => void
}) {
  const key = useShortcutLabel(entry.binding)
  useShortcut(entry.binding, () => onPick(entry.type), enabled)
  return (
    <MenuItem icon={iconFor(entry.type)} shortcut={key.shown} onSelect={() => onPick(entry.type)}>
      {entry.label}
    </MenuItem>
  )
}

/** The modal create menu at the pointer: create Stint (only with no live Stint), Task, Note, Event and Reminder, each with a key. */
export function CreateMenu({ request, open, onCreated, onClose, onClosed }: CreateMenuProps) {
  const live = useStint()
  // The request a row was picked for, so a second pick (a key, then Radix's own select) adds nothing.
  const pickedFor = useRef<CreateRequest | null>(null)
  useScope('create-menu', open)

  const pick = useCallback(
    (type: CreatableType) => {
      if (request === null || pickedFor.current === request) return
      pickedFor.current = request
      const id = createItem(type, request.date, request.minute)
      onCreated({ date: request.date, id })
      onClose()
    },
    [onClose, onCreated, request],
  )

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) onClose()
    },
    [onClose],
  )

  // A pointer open would focus the menu box; the first row is where the keys start. Focusing it as the content
  // attaches (before Radix's own mount focus runs) makes Radix keep it.
  const focusFirstRow = useCallback((node: HTMLDivElement | null) => {
    node?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [])

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      // Never back to the hidden trigger: after a pick the new item takes focus, else the owner restores it.
      event.preventDefault()
      onClosed(request !== null && pickedFor.current === request)
    },
    [onClosed, request],
  )

  if (request === null) return null
  const entries = createMenuEntries(live !== undefined)

  return (
    <Menu modal open={open} onOpenChange={handleOpenChange}>
      <MenuTrigger asChild>
        <span
          aria-hidden
          tabIndex={-1}
          className="pointer-events-none fixed size-0"
          style={{ left: request.point.x, top: request.point.y }}
        />
      </MenuTrigger>
      <MenuContent
        ref={focusFirstRow}
        aria-label={createMenuLabel(request.date, request.minute)}
        aria-labelledby={undefined}
        side="bottom"
        align="start"
        sideOffset={0}
        className="min-w-120"
        onCloseAutoFocus={handleCloseAutoFocus}
        onPointerDownOutside={swallowNextClick}
      >
        {entries.map((entry) => (
          <CreateMenuRow key={entry.type} entry={entry} enabled={open} onPick={pick} />
        ))}
      </MenuContent>
    </Menu>
  )
}
