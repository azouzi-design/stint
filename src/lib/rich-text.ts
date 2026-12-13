import type { JSONContent } from '@tiptap/react'

/** Rich text as a TipTap JSON document (a type import only, so no editor code loads). */
export type RichText = JSONContent

/** Builds a document with one paragraph per string; an empty string makes an empty paragraph. */
export function richText(...paragraphs: readonly string[]): RichText {
  return {
    type: 'doc',
    content: paragraphs.map((text) =>
      text.length > 0 ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' },
    ),
  }
}

// Nodes whose children are inline text; every other node with children holds blocks.
const INLINE_HOLDERS: ReadonlySet<string> = new Set(['paragraph', 'heading', 'codeBlock'])

function nodeText(node: RichText): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return ' '
  const children = (node.content ?? []).map(nodeText)
  return children.join(node.type !== undefined && INLINE_HOLDERS.has(node.type) ? '' : ' ')
}

/** The plain text of a document: paragraphs and list items joined by a space, line breaks as spaces. */
export function richTextToPlain(doc: RichText | null | undefined): string {
  if (doc === null || doc === undefined) return ''
  return nodeText(doc).replace(/\s+/g, ' ').trim()
}

/** The text up to and including the first '.', '!' or '?', or the whole text when there is none. */
export function firstSentence(doc: RichText | null | undefined): string {
  const plain = richTextToPlain(doc)
  const match = /^[^.!?]*[.!?]/.exec(plain)
  return match === null ? plain : match[0]
}
