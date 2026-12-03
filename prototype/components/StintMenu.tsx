import { ContextMenu } from 'radix-ui'
import PlayIcon from 'pixelarticons/svg/play.svg?react'
import CloseIcon from 'pixelarticons/svg/close.svg?react'
import { sessionTasksKey } from '../lib/details'
import { isPhoneOrTablet } from '../lib/device'
import { menuClass, menuItem } from '../lib/menu'
import { useStartOverlay } from '../lib/startOverlay'
import { useStore } from '../store'
import type { ProcessItem, RoutineItem, TaskItem } from '../types'

type Source = TaskItem | RoutineItem | ProcessItem

/**
 * The right-click entry on a task, routine task or process. Nothing running: opens the start overlay,
 * named after it (a task then becomes the Stint; see startSession). A Stint running: a task moves into
 * its tasks; a routine task or process stays put and a task with its name is added there.
 * Not on phones and tablets: Stints are computer-only.
 */
export function StintMenuItem({ item }: { item: Source }) {
  const session = useStore((s) => s.activeSession)
  if (isPhoneOrTablet) return null

  function select() {
    const s = useStore.getState()
    if (!session) {
      s.openDetails(null)
      // Once the menu has closed, so focus lands in the overlay.
      return void setTimeout(() => useStartOverlay.getState().openFrom(item.id), 0)
    }
    const container = sessionTasksKey(session.itemId)
    if (item.type === 'task') s.moveItem(item.id, container, Infinity)
    else s.addItem(container, null, { type: 'task', text: item.text, done: false }, item.projectId)
  }

  return (
    <ContextMenu.Item className={menuItem} onSelect={select}>
      <PlayIcon className="size-12 shrink-0 text-icon" aria-hidden />
      {session ? 'Add to current Stint' : 'Make a Stint'}
    </ContextMenu.Item>
  )
}

/** Right-click menu of a line in a popup (a Stint's task, a routine's task, a process): Make a Stint
 *  (not for a Stint's own tasks) and Clear, which does what the line's × does. */
export function LineMenu({
  item,
  onClear,
  stint = true,
  children,
}: {
  item: Source
  onClear: () => void
  stint?: boolean
  children: React.ReactNode
}) {
  if (isPhoneOrTablet) return children
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <div data-line-menu="">{children}</div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className={menuClass} onCloseAutoFocus={(e) => e.preventDefault()}>
          {stint && (
            <>
              <StintMenuItem item={item} />
              <ContextMenu.Separator className="my-4 h-px bg-border" />
            </>
          )}
          <ContextMenu.Item className={menuItem} onSelect={onClear}>
            <CloseIcon className="size-12 shrink-0 text-icon" aria-hidden />
            Clear
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}
