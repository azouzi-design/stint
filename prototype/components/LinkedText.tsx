import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { Fragment, Slice } from '@tiptap/pm/model'
import { cn } from '@/lib/utils'
import { extensions, LINK_EVENT } from '../lib/editor'
import { fromDoc, normalizeUrl, toDoc } from '../lib/rich'

interface Props {
  value: string
  /** Saves the text (links as markdown). False = not accepted: the saved value is put back. */
  onSave: (text: string) => boolean | void
  /** Notes: several lines, saved as typed. Otherwise one paragraph, saved on Enter / leaving it. */
  multiline?: boolean
  autoFocus?: boolean
  placeholder?: string
  label: string
  className?: string
}

/** A text field in a popup that can hold links (select text, then ⌘K or right-click → Link). */
export function LinkedText({ value, onSave, multiline, autoFocus, placeholder, label, className }: Props) {
  const [link, setLink] = useState<string | null>(null) // non-null = link input open
  const wrap = useRef<HTMLDivElement>(null)
  const latest = useRef({ value, onSave })
  useLayoutEffect(() => {
    latest.current = { value, onSave }
  })

  const editor = useEditor({
    extensions,
    content: toDoc(value, multiline),
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: { role: 'textbox', 'aria-label': label, 'aria-multiline': String(!!multiline) },
      transformPastedText: (t) => (multiline ? t : t.replace(/\s*\n\s*/g, ' ')),
      // Plain text keeps its lines as they are, copied out and pasted in (blank ones too).
      clipboardTextSerializer: (slice) => slice.content.textBetween(0, slice.content.size, '\n'),
      clipboardTextParser: (text, $context) => {
        const { schema } = $context.doc.type
        const lines = text.split(/\r\n?|\n/).map((l) => schema.nodes.paragraph.create(null, l ? schema.text(l, $context.marks()) : null))
        return new Slice(Fragment.from(lines), 1, 1)
      },
    },
    onUpdate: ({ editor }) => {
      if (multiline) latest.current.onSave(fromDoc(editor.getJSON(), true))
    },
  })

  // Saved value changed (here or on another device): show it, unless it's being typed in.
  useEffect(() => {
    if (!editor || editor.isFocused || fromDoc(editor.getJSON(), multiline) === value) return
    editor.commands.setContent(toDoc(value, multiline), { emitUpdate: false })
  }, [editor, value, multiline])

  const empty = useEditorState({ editor, selector: ({ editor }) => editor?.isEmpty })

  useLayoutEffect(() => {
    if (autoFocus) editor?.commands.focus('end')
  }, [editor, autoFocus])

  function openLink() {
    if (!editor) return
    const { from, to } = editor.state.selection
    if (from !== to || editor.isActive('link')) setLink(editor.getAttributes('link').href ?? '')
  }
  useEffect(() => {
    const el = wrap.current
    el?.addEventListener(LINK_EVENT, openLink)
    return () => el?.removeEventListener(LINK_EVENT, openLink)
  })

  function commit() {
    if (multiline || !editor) return
    const text = fromDoc(editor.getJSON()).trim()
    if (text === latest.current.value) return
    if (latest.current.onSave(text) === false) editor.commands.setContent(toDoc(latest.current.value), { emitUpdate: false })
  }

  function applyLink() {
    if (!editor || link === null) return
    const chain = editor.chain().focus().extendMarkRange('link')
    if (link.trim()) chain.setLink({ href: normalizeUrl(link.trim()) })
    else chain.unsetLink()
    chain.run()
    editor.commands.setTextSelection(editor.state.selection.to) // so typing doesn't replace the link
    setLink(null)
  }

  return (
    <div
      ref={wrap}
      data-linkable=""
      // A press on the padding mustn't take the focus away from the text.
      onMouseDown={(e) => !(e.target as HTMLElement).closest('[contenteditable], input') && e.preventDefault()}
      className="linked-text min-w-0 flex-1"
      onBlur={(e) => !wrap.current?.contains(e.relatedTarget) && commit()}
      onKeyDownCapture={(e) => {
        if (link !== null) return // the link input handles its own keys
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault()
          openLink()
        } else if (e.key === 'Enter' && !multiline) {
          e.preventDefault()
          e.stopPropagation()
          commit()
          editor?.commands.blur()
        } else if (e.key === 'Escape' && !multiline && editor && fromDoc(editor.getJSON()) !== value) {
          e.stopPropagation() // first Escape undoes the edit, the next one closes the popup
          editor.commands.setContent(toDoc(value))
        }
      }}
    >
      <div className={cn('relative', className)}>
        <EditorContent editor={editor} />
        {empty && placeholder && (
          <span className="pointer-events-none absolute inset-0 truncate p-[inherit] text-muted-foreground">{placeholder}</span>
        )}
      </div>
      {link !== null && (
        <input
          autoFocus
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return
            e.preventDefault()
            e.stopPropagation()
            if (e.key === 'Enter') return applyLink()
            setLink(null)
            editor?.commands.focus()
          }}
          placeholder="Paste a link, Enter to save"
          aria-label="Link URL"
          className="h-24 w-full rounded-4 bg-muted px-6 text-foreground outline-none placeholder:text-muted-foreground"
        />
      )}
    </div>
  )
}
