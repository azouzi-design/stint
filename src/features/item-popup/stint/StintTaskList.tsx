import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { addStintTask, deleteItem, updateTask, useStintTasks, type StintItem, type TaskItem } from '@/data'
import { cn } from '@/lib/utils'
import { SquarePlaceholderIcon } from '@/ui/icons/SquarePlaceholderIcon'
import { TaskCheckbox } from '@/ui/TaskCheckbox'

const LINE = 'flex h-28 shrink-0 items-center gap-6 rounded-8 px-6'
const FIELD = 'h-20 min-w-0 flex-1 rounded-4 bg-transparent text-12 outline-hidden focus-visible:shadow-focus'
/** Every text field of the list, the add line last: where `Enter` moves to. */
const FIELDS = 'input[data-task-field]'

/** `Enter`, unless it only confirms an input method's candidate. */
const isEnter = (event: KeyboardEvent): boolean => event.key === 'Enter' && !event.nativeEvent.isComposing

/** One task: its checkbox and text. A text you cleared removes the task once focus leaves the line or the popup closes. */
function TaskLine({ task }: { readonly task: TaskItem }) {
  // Set once the text is changed here, so an untouched stored task is never removed.
  const dirty = useRef(false)
  const latest = useRef(task.text)

  useEffect(
    () => () => {
      if (dirty.current && latest.current.trim() === '') deleteItem(task.id)
    },
    [task.id],
  )

  const handleBlur = (event: FocusEvent<HTMLLIElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    if (dirty.current && latest.current.trim() === '') deleteItem(task.id)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isEnter(event)) return
    event.preventDefault()
    const fields = Array.from(event.currentTarget.closest('ul')?.querySelectorAll<HTMLInputElement>(FIELDS) ?? [])
    fields[fields.indexOf(event.currentTarget) + 1]?.focus()
  }

  return (
    <li className={cn(LINE, 'bg-muted')} onBlur={handleBlur}>
      <TaskCheckbox
        aria-label={task.text.trim() === '' ? 'Task' : task.text}
        checked={task.done}
        onCheckedChange={(done) => updateTask(task.id, { done })}
      />
      <input
        data-task-field=""
        type="text"
        aria-label="Task"
        autoComplete="off"
        value={task.text}
        onChange={(event) => {
          dirty.current = true
          latest.current = event.target.value
          updateTask(task.id, { text: event.target.value })
        }}
        onKeyDown={handleKeyDown}
        className={cn(FIELD, task.done && 'text-foreground-tertiary line-through')}
      />
    </li>
  )
}

/** The last line: `Enter`, leaving it or closing the popup turns its text into a task. */
function AddLine({ stintId, count }: { readonly stintId: string; readonly count: number }) {
  const [text, setText] = useState('')
  // The text not yet added; emptied before adding, so no path adds it twice.
  const pending = useRef('')
  const inputRef = useRef<HTMLInputElement>(null)
  const reveal = useRef(false)

  const write = (next: string) => {
    pending.current = next
    setText(next)
  }
  const add = (): boolean => {
    const value = pending.current
    if (value.trim() === '') return false
    write('')
    return addStintTask(stintId, value) !== undefined
  }

  useEffect(
    () => () => {
      if (pending.current.trim() !== '') addStintTask(stintId, pending.current)
      pending.current = ''
    },
    [stintId],
  )

  // Once the new task has its line, the add line moved down: bring it back into view.
  useLayoutEffect(() => {
    if (!reveal.current) return
    reveal.current = false
    inputRef.current?.scrollIntoView({ block: 'nearest' })
  }, [count])

  return (
    <li className={LINE}>
      <span aria-hidden className="flex size-14 shrink-0 text-muted-foreground *:size-full">
        <SquarePlaceholderIcon size={14} />
      </span>
      <input
        ref={inputRef}
        data-task-field=""
        type="text"
        aria-label="Add a task"
        placeholder="Add a task"
        autoComplete="off"
        value={text}
        onChange={(event) => write(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (!isEnter(event)) return
          event.preventDefault()
          if (add()) reveal.current = true
        }}
        className={cn(FIELD, 'placeholder:text-icon')}
      />
    </li>
  )
}

/** A Stint's own to do list: its tasks in order, then the add line. Eight tasks show before it scrolls. */
export function StintTaskList({ stint }: { readonly stint: StintItem }) {
  const tasks = useStintTasks(stint.id)
  return (
    <ul
      aria-label="Tasks"
      className="m-0 flex max-h-290 shrink-0 list-none flex-col gap-2 overflow-y-auto rounded-12 border border-border bg-background p-10 shadow-sm"
    >
      {tasks.map((task) => (
        <TaskLine key={task.id} task={task} />
      ))}
      <AddLine stintId={stint.id} count={tasks.length} />
    </ul>
  )
}
