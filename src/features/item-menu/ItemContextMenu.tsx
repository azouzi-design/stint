import { useCallback, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useShortcut, useShortcutLabel } from '@/app'
import {
  clearItem,
  copyItem,
  cutItem,
  itemMenuState,
  moveErrorMessage,
  pasteItem,
  storedTimes,
  useClipboard,
  useItem,
  type DayRef,
  type MoveError,
  type PasteTarget,
  type Result,
} from '@/data'
import { CLEARED_MESSAGE, COPIED_MESSAGE, CUT_MESSAGE, pastedMessage } from '@/lib/announcements'
import type { RevealTarget } from '@/lib/create-request'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/ui/ContextMenu'
import { ClipboardIcon } from '@/ui/icons/ClipboardIcon'
import { Scissors1Icon } from '@/ui/icons/Scissors1Icon'
import { SquareBehindSquare1Icon } from '@/ui/icons/SquareBehindSquare1Icon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { announce } from '@/ui/announce'
import { anchorElement, readInput } from './read-input'
import { menuTarget, type MenuInput } from './target'

export type ItemContextMenuProps = {
  readonly children: ReactNode
  /** Called with a pasted item, so the grid can select it, focus it and scroll it into view. */
  readonly onReveal: (target: RevealTarget) => void
}

interface Target {
  readonly input: MenuInput
  readonly ref?: DayRef
  readonly paste: PasteTarget
}

const targetOf = (input: MenuInput): Target => ({ input, ...menuTarget(input) })

/** The input of the focused item, day or card; undefined anywhere else (a checkbox, the side panel, page text). */
function focusedInput(): MenuInput | undefined {
  const element = document.activeElement
  if (!(element instanceof Element) || element.closest('[data-row-check]') !== null) return undefined
  if (element.closest('[data-calendar], [data-popover-day]') === null) return undefined
  if (element.closest('[data-item]') === null && !element.matches('[data-column], [data-day]')) return undefined
  return readInput(element, undefined)
}

/**
 * One right click menu for both views (spec 0015): Copy, Cut, Paste and Clear on an item, Paste alone on empty space.
 * It also owns the clipboard keys, which act on the focused item or day and leave every other key to the page.
 */
export function ItemContextMenu({ children, onReveal }: ItemContextMenuProps) {
  const clipboard = useClipboard()
  const [target, setTarget] = useState<Target | null>(null)
  const item = useItem(target?.ref?.id ?? '')
  const scope = useRef<HTMLDivElement>(null)
  const returnFocus = useRef(true)
  /** Set while `item.menu` dispatches its synthetic contextmenu, so the coordinates are not read as a pointer. */
  const fromKeyboard = useRef(false)
  /** Where focus goes when the menu closes; set by Cut and Clear, which remove the item. */
  const focusAfter = useRef<MenuInput | null>(null)
  const state = itemMenuState(target?.ref === undefined ? undefined : item, clipboard)
  const labels = {
    copy: useShortcutLabel('item.copy'),
    cut: useShortcutLabel('item.cut'),
    paste: useShortcutLabel('item.paste'),
    clear: useShortcutLabel('item.clear'),
  }

  const focusDay = useCallback((input: MenuInput) => {
    const root = scope.current
    if (root === null) return
    const day = anchorElement(root, { ...input, itemId: null })
    day?.focus({ preventScroll: true })
  }, [])

  const say = (result: Result<unknown, MoveError>, message: string) =>
    announce(result.ok ? message : moveErrorMessage(result.error))

  const act = useCallback(
    (kind: 'copy' | 'cut' | 'paste' | 'clear', at: Target) => {
      returnFocus.current = kind !== 'paste'
      focusAfter.current = null
      if (kind === 'copy') {
        if (at.ref !== undefined && copyItem(at.ref, new Date())) announce(COPIED_MESSAGE)
        return
      }
      if (kind === 'paste') {
        const result = pasteItem(at.paste)
        if (!result.ok) return announce(moveErrorMessage(result.error))
        announce(pastedMessage(result.value.date, storedTimes(result.value.id)?.startMin ?? null))
        onReveal({ ...result.value, open: false })
        return
      }
      if (at.ref === undefined) return
      const result = kind === 'cut' ? cutItem(at.ref) : clearItem(at.ref)
      say(result, kind === 'cut' ? CUT_MESSAGE : CLEARED_MESSAGE)
      // A refused Cut or Clear leaves the item and its focus alone; a done one moves focus to the day.
      if (!result.ok) return
      focusAfter.current = { ...at.input, itemId: null }
      focusDay(at.input)
    },
    [focusDay, onReveal],
  )

  const handleContextMenu = useCallback((event: MouseEvent<HTMLElement>) => {
    const element = event.target instanceof Element ? event.target : null
    const point = fromKeyboard.current ? undefined : { x: event.clientX, y: event.clientY }
    fromKeyboard.current = false
    const input = element === null ? undefined : readInput(element, point)
    if (input === undefined) {
      // Nothing here to act on: no menu, and not the browser's either.
      event.preventDefault()
      return
    }
    returnFocus.current = true
    setTarget(targetOf(input))
    // A right click on an item selects and focuses it, with no popup.
    element?.closest<HTMLElement>('[data-item]')?.focus({ preventScroll: true })
  }, [])

  // Keys act on the focused item or day, and decline anywhere else so the page keeps its own.
  const withFocused = (run: (at: Target) => void) => () => {
    const input = focusedInput()
    if (input === undefined) return false
    run(targetOf(input))
    return undefined
  }
  /** Copy, Cut and Clear need a focused item; on a bare day they decline. */
  const withItem = (kind: 'copy' | 'cut' | 'clear') => () => {
    const input = focusedInput()
    if (input === undefined || input.itemId === null) return false
    act(kind, targetOf(input))
    return undefined
  }
  useShortcut('item.copy', withItem('copy'))
  useShortcut('item.cut', withItem('cut'))
  useShortcut('item.clear', withItem('clear'))
  useShortcut('item.delete', withItem('clear'))
  useShortcut('item.paste', () => (clipboard === null ? false : withFocused((at) => act('paste', at))()))
  useShortcut('item.menu', () => {
    const element = document.activeElement
    if (focusedInput() === undefined || !(element instanceof HTMLElement)) return false
    const box = element.getBoundingClientRect()
    fromKeyboard.current = true
    element.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: box.left, clientY: box.bottom }),
    )
    fromKeyboard.current = false
    return undefined
  })

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div ref={scope} data-calendar className="absolute inset-0" onContextMenu={handleContextMenu}>
          {children}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent
        aria-label="Item"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!returnFocus.current || target === null || scope.current === null) return
          anchorElement(scope.current, focusAfter.current ?? target.input)?.focus({ preventScroll: true })
        }}
      >
        {target !== null && (
          <>
            {target.ref !== undefined && (
              <>
                <ContextMenuItem icon={<SquareBehindSquare1Icon />} shortcut="Mod+C" shownShortcut={labels.copy.shown} onSelect={() => act('copy', target)}>
                  Copy
                </ContextMenuItem>
                {state.cut && (
                  <ContextMenuItem icon={<Scissors1Icon />} shortcut="Mod+X" shownShortcut={labels.cut.shown} onSelect={() => act('cut', target)}>
                    Cut
                  </ContextMenuItem>
                )}
              </>
            )}
            <ContextMenuItem icon={<ClipboardIcon />} shortcut="Mod+V" shownShortcut={labels.paste.shown} disabled={!state.paste} onSelect={() => act('paste', target)}>
              Paste
            </ContextMenuItem>
            {target.ref !== undefined && state.clear && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem icon={<TrashCanIcon />} shortcut="Backspace" shownShortcut="⌫" onSelect={() => act('clear', target)}>
                  Clear
                </ContextMenuItem>
              </>
            )}
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}
