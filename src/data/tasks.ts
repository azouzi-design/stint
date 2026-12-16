import type { TaskItem } from './types'

export type TaskPatch = Partial<Pick<TaskItem, 'text' | 'done'>>

/** A task with a patch applied, the text kept as typed; the same object when nothing changes. */
export function applyTaskPatch(task: TaskItem, patch: TaskPatch): TaskItem {
  const { text = task.text, done = task.done } = patch
  return text === task.text && done === task.done ? task : { ...task, text, done }
}
