import { useImperativeHandle, type Ref } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import type { RichText } from '@/lib/rich-text'
import { cn } from '@/lib/utils'
import { richTextBox } from './rich-text-box'

export type RichTextEditorProps = {
  /** The stored document, taken once as the first content. */
  readonly value: RichText | null
  readonly onChange: (value: RichText) => void
  readonly 'aria-label': string
  readonly placeholder?: string
  readonly className?: string
  readonly ref?: Ref<RichTextHandle>
}

export interface RichTextHandle {
  /** Moves focus to the end of the text. */
  readonly focusEnd: () => void
}

const isWebUrl = (url: string): boolean => /^https?:\/\//i.test(url)

/** The TipTap editor behind `RichTextField`: import that instead, so this code stays lazy. */
export function RichTextEditor({ value, onChange, placeholder, className, ref, ...props }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          autolink: true,
          linkOnPaste: true,
          openOnClick: false,
          // No other scheme becomes a link, typed, pasted or loaded.
          shouldAutoLink: isWebUrl,
          isAllowedUri: isWebUrl,
        },
      }),
    ],
    content: value ?? '',
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': props['aria-label'],
        class: 'rich-text min-h-full flex-1 p-10 outline-hidden wrap-break-word',
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getJSON()),
  })
  useImperativeHandle(ref, () => ({ focusEnd: () => void editor?.commands.focus('end') }), [editor])
  const isEmpty = useEditorState({ editor, selector: ({ editor: current }) => current?.isEmpty ?? true })

  return (
    <div className={cn(richTextBox, 'focus-within:shadow-focus', className)}>
      {isEmpty && placeholder !== undefined && (
        <span aria-hidden className="pointer-events-none absolute top-10 left-10 text-icon">
          {placeholder}
        </span>
      )}
      <EditorContent editor={editor} className="flex flex-1 flex-col" />
    </div>
  )
}
