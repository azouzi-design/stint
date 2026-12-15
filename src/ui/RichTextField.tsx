import { lazy, Suspense } from 'react'
import { cn } from '@/lib/utils'
import type { RichTextEditorProps } from './RichTextEditor'
import { richTextBox } from './rich-text-box'

// The editor code only downloads when the first field with it shows up.
const RichTextEditor = lazy(() => import('./RichTextEditor').then((module) => ({ default: module.RichTextEditor })))

export type RichTextFieldProps = RichTextEditorProps

/** Rich text that saves as you type. The stored document is read once, so mount one per item (`key`). */
export function RichTextField(props: RichTextFieldProps) {
  return (
    <Suspense fallback={<div aria-hidden className={cn(richTextBox, props.className)} />}>
      <RichTextEditor {...props} />
    </Suspense>
  )
}
