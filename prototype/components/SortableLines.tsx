// Drag to reorder the lines of a popup (a Stint's tasks, a routine's tasks, the processes).
// Its own drag context: these drags stay inside the popup, apart from the calendar's.
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type Modifier } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import GripIcon from 'pixelarticons/svg/more-vertical.svg?react'
import { cn } from '@/lib/utils'

const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 })

/** Lines that can also be dragged out of the popup onto a day of the calendar. */
interface Out {
  label: (id: string) => string
  onDrop: (id: string, date: string) => void
}

/** Once a drag leaves the popup, the popup gets out of the way (it covers days), a chip follows the
 *  pointer and the day under it is outlined. Returns the chip and the drag's start / end. */
function useDragOut(out: Out | undefined) {
  const [chip, setChip] = useState<{ id: string; x: number; y: number } | null>(null)
  const stop = useRef<(drop: boolean) => boolean>(() => false)

  function start(id: string, line: Element | null) {
    const popup = line?.closest<HTMLElement>('[data-radix-popper-content-wrapper]')
    if (!out || !popup) return
    let day: HTMLElement | null = null
    let left = false
    const mark = (next: HTMLElement | null) => {
      day?.removeAttribute('data-drop')
      next?.setAttribute('data-drop', '')
      day = next
    }
    const move = (x: number, y: number) => {
      const r = popup.getBoundingClientRect()
      left ||= x < r.left || x > r.right || y < r.top || y > r.bottom
      if (!left) return
      popup.style.visibility = 'hidden'
      mark(document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-day]') ?? null)
      setChip({ id, x, y })
    }
    const mouse = (e: MouseEvent) => move(e.clientX, e.clientY)
    const touch = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY)
    window.addEventListener('mousemove', mouse)
    window.addEventListener('touchmove', touch)
    stop.current = (drop) => {
      window.removeEventListener('mousemove', mouse)
      window.removeEventListener('touchmove', touch)
      const date = day?.dataset.day
      mark(null)
      popup.style.visibility = ''
      setChip(null)
      stop.current = () => false
      if (drop && date) out.onDrop(id, date)
      return left
    }
  }

  return { chip, start, end: (drop: boolean) => stop.current(drop) }
}

export function SortableLines({ ids, onReorder, out, children }: { ids: string[]; onReorder: (ids: string[]) => void; out?: Out; children: React.ReactNode }) {
  const drag = useDragOut(out)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 3 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
  )
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={out ? [] : [vertical]}
      autoScroll={!out}
      onDragStart={({ active, activatorEvent }) => drag.start(String(active.id), activatorEvent.target as Element)}
      onDragCancel={() => drag.end(false)}
      onDragEnd={({ active, over }) => {
        if (drag.end(true)) return // it left the popup: not a reorder
        if (over && over.id !== active.id) onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
      {drag.chip &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 max-w-[14rem] truncate rounded-4 border border-neutral-30 bg-background px-8 py-4 text-[0.857rem] shadow-md"
            style={{ left: drag.chip.x + 12, top: drag.chip.y + 8 }}
          >
            {out!.label(drag.chip.id)}
          </div>,
          document.body,
        )}
    </DndContext>
  )
}

/** One line, dragged by the grip in its left margin (its fields stay free for typing and sliding). */
export function SortableLine({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      data-line=""
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('group/sort relative', isDragging && 'z-10 bg-muted')}
    >
      <span
        ref={setActivatorNodeRef}
        {...listeners}
        title="Drag to move"
        className="absolute top-0 left-0 flex h-24 w-12 cursor-grab touch-none items-center justify-center text-icon opacity-0 group-hover/sort:opacity-100 pointer-coarse:opacity-60"
      >
        <GripIcon className="size-12" />
      </span>
      {children}
    </div>
  )
}
