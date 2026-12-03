import Link from '@tiptap/extension-link'
import StarterKit from '@tiptap/starter-kit'

// Every text we edit is plain text + links only.
export const extensions = [
  StarterKit.configure({
    blockquote: false,
    bold: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    dropcursor: false,
    gapcursor: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    italic: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    strike: false,
    trailingNode: false,
    underline: false,
    link: false,
  }),
  // Non-inclusive: text typed right after a link is not absorbed into it.
  Link.extend({ inclusive: () => false }).configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    defaultProtocol: 'https',
  }),
]

/** Sent by the text menu's "Link" to the closest `[data-linkable]` element. */
export const LINK_EVENT = 'stint:link'
