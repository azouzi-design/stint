import { useCallback, useEffect, useRef } from 'react'
import { deleteItem, updateTask, type TaskItem } from '@/data'
import { cn } from '@/lib/utils'
import { PopupShell, type PopupCloseReason } from '@/ui/PopupShell'
import { TaskCheckbox } from '@/ui/TaskCheckbox'
import type { PopupBodyProps } from '../popup-props'
import { ROW_CHECK, TEXT_MAX } from '../shared'
import { useRefocusTitle } from '../useRefocusTitle'

export type TaskPopupProps = PopupBodyProps & { readonly task: TaskItem }

/** The task popup (Figma `Frame 64`): one line, its checkbox and its text. Clearing the text removes the task. */
export function TaskPopup({ task, open, getAnchor, focusTitle, onClose, onPressOutside, returnFocus }: TaskPopupProps) {
  const textRef = useRefocusTitle(focusTitle)
  // Set once the text is changed here, so an untouched stored task is never removed.
  const dirty = useRef(false)
  const latest = useRef(task.text)
  const emptied = useCallback(() => dirty.current && latest.current.trim() === '', [])

  // A click outside only closes the popup, and switching items replaces it: both remove an emptied task here.
  useEffect(() => {
    if (!open && emptied()) deleteItem(task.id)
  }, [emptied, open, task.id])
  useEffect(
    () => () => {
      if (emptied()) deleteItem(task.id)
    },
    [emptied, task.id],
  )

  // From the keyboard the row is about to go, so focus moves to its day instead.
  const close = (reason: PopupCloseReason) => {
    if (reason === 'outside' || !emptied()) return onClose(reason)
    onClose('delete')
    deleteItem(task.id)
  }

  const name = task.text.trim() === '' ? 'untitled' : task.text

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) close(reason ?? 'outside')
      }}
      getAnchor={getAnchor}
      keepOpenOnItem={task.id}
      ignoreOutside={ROW_CHECK}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      header="hidden"
      title={`Task, ${name}`}
    >
      <div className="flex h-38 shrink-0 items-center gap-8 rounded-8 bg-muted pr-6 pl-11">
        <TaskCheckbox aria-label="Done" checked={task.done} onCheckedChange={(done) => updateTask(task.id, { done })} />
        <input
          ref={textRef}
          data-title=""
          type="text"
          aria-label="Task"
          autoComplete="off"
          maxLength={TEXT_MAX}
          placeholder="Name this task"
          value={task.text}
          onChange={(event) => {
            dirty.current = true
            latest.current = event.target.value
            updateTask(task.id, { text: event.target.value })
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            close('escape')
          }}
          className={cn(
            'h-20 min-w-0 flex-1 rounded-4 bg-transparent text-13 outline-hidden placeholder:text-foreground-tertiary focus-visible:shadow-focus',
            task.done && 'text-foreground-tertiary line-through',
          )}
        />
      </div>
    </PopupShell>
  )
}
