import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Editor } from '@tiptap/react'
import CheckboxIcon from 'pixelarticons/svg/checkbox.svg?react'
import ClipboardIcon from 'pixelarticons/svg/clipboard.svg?react'
import CopyIcon from 'pixelarticons/svg/copy.svg?react'
import CutIcon from 'pixelarticons/svg/cut.svg?react'
import LinkIcon from 'pixelarticons/svg/link.svg?react'
import TrashIcon from 'pixelarticons/svg/trash.svg?react'
import { LINK_EVENT } from '../lib/editor'
import { menuClass } from '../lib/menu'
import { isMac } from '../lib/startOverlay'

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLElement

interface Open {
  x: number
  y: number
  field: Field
  selected: boolean
  /** null = this field can't hold links. */
  link: HTMLElement | null
}

const FIELD = 'textarea, input:not([type=checkbox]):not([type=range]), [contenteditable=true]'
/** Set on a TipTap editor's DOM by TipTap itself. */
const editorOf = (el: Field) => (el as HTMLElement & { editor?: Editor }).editor

const linkable = (field: Field) => field.closest<HTMLElement>('[data-linkable]')

/** Under the selected text. Inputs don't tell where their selection is: under the field, at `x`. */
function below(field: Field, x: number) {
  const range = field.isContentEditable && window.getSelection()?.rangeCount ? window.getSelection()!.getRangeAt(0) : null
  const rect = range?.getBoundingClientRect() ?? field.getBoundingClientRect()
  return { x: range ? rect.left : x, y: rect.bottom + 6 }
}

function hasSelection(el: Field) {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.selectionStart !== el.selectionEnd
  return !window.getSelection()?.isCollapsed
}

/**
 * Our menu for text being edited (instead of the browser's long one): Cut, Copy, Paste, Delete, Select all,
 * Link. It opens on a right-click, and under a chunk of text as soon as it's selected (mouse or keyboard).
 * A popup line that has its own row menu (data-line-menu) keeps it until the text is being edited.
 * Touch keeps the system's menu.
 */
export function TextMenu() {
  const [open, setOpen] = useState<Open | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let editing: Element | null = null // what had the focus before the button went down
    let pressed: Field | null = null // the field a left-button press (maybe a selection) started in
    let touch = false
    const show = (field: Field, at: { x: number; y: number }) =>
      setOpen({ ...at, field, selected: hasSelection(field), link: linkable(field) })
    // Once the editor has caught up with the new selection.
    const showForSelection = (field: Field, x?: number) =>
      setTimeout(() => {
        if (document.activeElement === field && hasSelection(field)) show(field, below(field, x ?? field.getBoundingClientRect().left))
      })
    const down = (e: PointerEvent) => {
      if (box.current?.contains(e.target as Node)) return
      touch = e.pointerType !== 'mouse'
      editing = document.activeElement
      pressed = !touch && e.button === 0 ? (e.target as HTMLElement).closest<HTMLElement>(FIELD) : null
      setOpen(null)
    }
    const up = (e: PointerEvent) => {
      if (pressed && e.button === 0) showForSelection(pressed, e.clientX)
      pressed = null
    }
    const menu = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (box.current?.contains(target)) return e.preventDefault()
      // Anywhere on the area being edited (its padding and marks too), not only on the letters.
      const area = target.closest('[data-linkable]')
      const field =
        target.closest<HTMLElement>(FIELD) ?? (area?.contains(document.activeElement) ? area.querySelector<HTMLElement>(FIELD) : null)
      if (!field || touch) return
      if (target.closest('[data-line-menu]') && editing !== field) return
      e.preventDefault()
      e.stopPropagation() // no row menu on top
      field.focus()
      show(field, { x: e.clientX, y: e.clientY })
    }
    const key = (e: KeyboardEvent) => {
      if (!box.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation() // closes the menu only
      }
      setOpen(null)
    }
    // Selected with the keyboard: Shift released, or ⌘A.
    const keyUp = (e: KeyboardEvent) => {
      const all = (isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'a'
      const field = (e.target as HTMLElement).closest?.<HTMLElement>(FIELD)
      if (field && (e.key === 'Shift' || all)) showForSelection(field)
    }
    const close = () => setOpen(null)
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('contextmenu', menu, true)
    window.addEventListener('keydown', key, true)
    window.addEventListener('keyup', keyUp, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('contextmenu', menu, true)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('keyup', keyUp, true)
      window.removeEventListener('resize', close)
    }
  }, [])

  useLayoutEffect(() => {
    const el = box.current
    if (!el || !open) return
    el.style.left = `${Math.min(open.x, window.innerWidth - el.offsetWidth - 8)}px`
    el.style.top = `${Math.min(open.y, window.innerHeight - el.offsetHeight - 8)}px`
    // Keeps popups underneath open: they close on a press that reaches the document.
    const stop = (e: Event) => e.stopPropagation()
    el.addEventListener('pointerdown', stop)
    return () => el.removeEventListener('pointerdown', stop)
  }, [open])

  if (!open) return null
  const { field, selected, link } = open
  const run = (action: () => void) => () => {
    setOpen(null)
    field.focus()
    action()
  }

  async function paste() {
    let text: string
    try {
      text = await navigator.clipboard.readText()
    } catch {
      return // clipboard access refused: ⌘V still works
    }
    if (!text) return
    const editor = editorOf(field)
    if (editor) editor.view.pasteText(text)
    else document.execCommand('insertText', false, field instanceof HTMLInputElement ? text.replace(/\s*\n\s*/g, ' ') : text)
  }

  function selectAll() {
    const editor = editorOf(field)
    if (editor) editor.commands.selectAll()
    else if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.select()
    // Stay for what comes next: the menu of the now selected text.
    setTimeout(() => setOpen({ ...open!, selected: hasSelection(field) }))
  }

  function remove() {
    const editor = editorOf(field)
    if (editor) editor.commands.deleteSelection()
    else document.execCommand('delete')
  }

  const mod = isMac ? '⌘' : 'Ctrl '
  const items = [
    { label: 'Cut', icon: CutIcon, keys: `${mod}X`, disabled: !selected, run: () => void document.execCommand('cut') },
    { label: 'Copy', icon: CopyIcon, keys: `${mod}C`, disabled: !selected, run: () => void document.execCommand('copy') },
    { label: 'Paste', icon: ClipboardIcon, keys: `${mod}V`, run: () => void paste() },
    { label: 'Delete', icon: TrashIcon, keys: '⌫', disabled: !selected, run: remove },
    { label: 'Select all', icon: CheckboxIcon, keys: `${mod}A`, run: selectAll },
    ...(link
      ? [{ label: 'Link', icon: LinkIcon, keys: `${mod}K`, disabled: !selected, run: () => void link.dispatchEvent(new Event(LINK_EVENT)) }]
      : []),
  ]

  return createPortal(
    <div
      ref={box}
      role="menu"
      aria-label="Text"
      data-row-editor-popover=""
      className={`${menuClass} pointer-events-auto fixed z-[60]`}
      onMouseDown={(e) => e.preventDefault()} // the field keeps its focus and selection
    >
      {items.map((i) => (
        <button
          key={i.label}
          type="button"
          role="menuitem"
          disabled={i.disabled}
          onClick={run(i.run)}
          className="flex h-28 w-full cursor-default items-center gap-8 rounded-4 px-8 text-foreground-secondary hover:bg-muted hover:text-foreground disabled:text-muted-foreground disabled:hover:bg-transparent"
        >
          <i.icon className="size-12 shrink-0 text-icon" aria-hidden />
          {i.label}
          <span className="ml-auto text-[0.786rem] text-foreground-tertiary">{i.keys}</span>
        </button>
      ))}
    </div>,
    document.body,
  )
}
