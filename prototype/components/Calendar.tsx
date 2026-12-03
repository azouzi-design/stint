import { useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  MeasuringStrategy,
} from '@dnd-kit/core'
import { isSameDay, isSameMonth } from 'date-fns'
import { dayKey, monthKey, monthWeeks, weekdayNames, weekKey } from '../lib/dates'
import { useSettings } from '../lib/settings'
import { markDragEnd, openRowMenu } from '../lib/touchMenu'
import { useIsMobile } from '../lib/useMedia'
import { canHold, useStore } from '../store'
import type { Item, Repeat } from '../types'
import { parseRoutineGroupId, sessionTasksKey } from '../lib/details'
import { useLists } from '../lib/lists'
import { layout } from '../lib/slots'
import { usePlan, PLAN_ROOM } from '../lib/plan'
import { cn } from '@/lib/utils'
import { DayCell } from './Cells'
import { PlanDrawer } from './PlanDrawer'
import { StatsDrawer } from './StatsDrawer'
import { RowView } from './ItemRow'
import { WeekPager } from './WeekView'

const GRID = 'grid grid-cols-7'

/** Desktop: the month grid. Mobile: one week at a time, swiped. */
export function Calendar() {
  const mobile = useIsMobile()
  return <DragAndDrop>{mobile ? <WeekPager /> : <MonthGrid />}</DragAndDrop>
}

function MonthGrid() {
  const month = useStore((s) => s.viewMonth)
  const weekStart = useSettings((s) => s.weekStart)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- monthWeeks reads the week start setting
  const weeks = useMemo(() => monthWeeks(month), [month, weekStart])
  const { get, sections } = useLists()
  const today = new Date()
  const panelOpen = usePlan((s) => s.pinned !== null)

  return (
    <div className={cn('min-w-[60rem] transition-[margin] duration-200', panelOpen && PLAN_ROOM)}>
      {/* Column headers */}
      <div className={`${GRID} sticky top-48 z-10 border-b border-neutral-30 bg-background`}>
        {weekdayNames().map((d) => (
          <div key={d} className="flex h-32 items-center px-6 text-group-title text-foreground-tertiary">
            {d}
          </div>
        ))}
      </div>

      {weeks.map((days) => (
        <div key={days[0].toISOString()} className={`${GRID} border-b border-neutral-30`}>
          {days.map((d) => (
            <DayCell
              key={d.toISOString()}
              container={dayKey(d)}
              date={d}
              inMonth={isSameMonth(d, month)}
              isToday={isSameDay(d, today)}
              items={get(dayKey(d))}
            />
          ))}
        </div>
      ))}

      {/* Side panels: Plan (weekly and monthly goals, notes, backlog) and Stats (focus time) */}
      <PlanDrawer
        month={month}
        monthCells={sections((s) => monthKey(month, s))}
        weeks={weeks.map((days) => ({ start: days[0], cells: sections((s) => weekKey(days[0], s)) }))}
      />
      <StatsDrawer month={month} />
    </div>
  )
}

// ─── Drag & drop ───────────────────────────────────────────────────────

/** Only what's on top under the pointer: an open side panel (Plan, Stats) floats over the calendar's right
 *  side, whose rows underneath mustn't take the drop (and the other way round). */
const onTop = (args: Parameters<CollisionDetection>[0], hits: ReturnType<CollisionDetection>) => {
  const p = args.pointerCoordinates
  const panel = [...document.querySelectorAll('[data-side-panel][data-open]')].find((el) => {
    const r = el.getBoundingClientRect()
    return !!p && p.x >= r.left && p.x < r.right && p.y >= r.top && p.y < r.bottom
  })
  return hits.filter((h) => {
    const node = args.droppableContainers.find((c) => c.id === h.id)?.node.current
    return (node?.closest('[data-side-panel]') ?? null) === (panel ?? null)
  })
}

// Prefer the row under the pointer; fall back to the list (container) under it.
const collision: CollisionDetection = (args) => {
  const hits = onTop(args, pointerWithin(args))
  const row = hits.find((h) => !String(h.id).startsWith('drop:'))
  if (row) return [row]
  if (hits.length) return [hits[0]]
  return onTop(args, rectIntersection(args))
}

/** Container + row where the dragged item should land: the row under the pointer, or (over the rest of
 *  a list) its first free row. */
function dropTarget({ active, over }: DragMoveEvent): { container: string; slot: number } | null {
  if (!over || over.id === active.id) return null
  const { items } = useStore.getState()
  const rowsOf = (container: string) =>
    layout(items.filter((i) => i.container === container && i.id !== active.id).sort((a, b) => a.order - b.order))
  const overId = String(over.id)
  if (overId.startsWith('slot:')) {
    const [container, slot] = overId.slice(5).split('|')
    return { container, slot: Number(slot) }
  }
  if (overId.startsWith('drop:')) {
    const container = overId.slice(5)
    if (items.find((i) => i.id === active.id)?.container === container) return null
    const rows = rowsOf(container)
    let slot = 0
    while (rows.has(slot)) slot++
    return { container, slot }
  }
  const target = items.find((i) => i.id === overId)
  if (!target) return null
  const list = items.filter((i) => i.container === target.container).sort((a, b) => a.order - b.order)
  const slot = [...layout(list)].find(([, i]) => i.id === overId)?.[0]
  return slot === undefined ? null : { container: target.container, slot }
}

/** Dropping *into* a row instead of beside it: a task onto a focus session (it joins the session's
 *  tasks), onto a routine row (it joins that routine) or onto a processes row (it becomes a process). null = an ordinary drop. */
type Into =
  | { kind: 'session'; id: string }
  | { kind: 'routine'; container: string; repeat: Repeat }
  | { kind: 'process'; container: string }
function dropInto(item: Item | undefined, overId: string | undefined): Into | null {
  if (item?.type !== 'task' || !overId) return null
  if (overId.startsWith('into:processes:')) return { kind: 'process', container: overId.slice('into:processes:'.length) }
  if (overId.startsWith('into:')) {
    const { container, repeat } = parseRoutineGroupId(overId.slice(5))
    return { kind: 'routine', container, repeat }
  }
  const over = useStore.getState().items.find((i) => i.id === overId)
  return over?.type === 'session' ? { kind: 'session', id: over.id } : null
}

const touchPoint = (e: Event) => {
  const t = 'touches' in e ? (e as TouchEvent).touches[0] ?? (e as TouchEvent).changedTouches[0] : null
  return t ? { x: t.clientX, y: t.clientY } : null
}

function DragAndDrop({ children }: { children: React.ReactNode }) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Touch: press and hold to lift a row; a quick swipe still scrolls the page / the week pager.
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 6 } }),
  )
  const [dragged, setDragged] = useState<{ item: Item; width: number } | null>(null)
  /** The items as they were when the drag began. */
  const origin = useRef<Item[] | null>(null)

  /** Container under the drop point (a row's list, an empty row, or the rest of a list). */
  const overContainer = (overId: string) => {
    if (overId.startsWith('drop:')) return overId.slice(5)
    if (overId.startsWith('slot:')) return overId.slice(5).split('|')[0]
    return useStore.getState().items.find((i) => i.id === overId)?.container
  }

  function onDragStart({ active }: DragStartEvent) {
    const s = useStore.getState()
    const item = s.items.find((i) => i.id === active.id)
    if (!item) return
    s.stopEditing()
    origin.current = s.items
    setDragged({ item, width: active.rect.current.initial?.width ?? 160 })
  }

  // The row moves live (within a list or into another one), so its placeholder previews where it lands.
  // onDragMove (not onDragOver): crossing from a row's lower half to its upper half must also update.
  function onDragMove(e: DragMoveEvent) {
    const s = useStore.getState()
    const item = s.items.find((i) => i.id === e.active.id)
    if (dropInto(item, e.over ? String(e.over.id) : undefined)) return // the target row highlights instead
    const target = dropTarget(e)
    if (!item || !target || !origin.current || !canHold(item, target.container)) return
    if (target.container === item.container && target.slot === item.slot) return
    s.placeItem(item.id, target.container, target.slot, origin.current)
  }

  function onDragEnd(e: DragEndEvent) {
    const s = useStore.getState()
    const id = String(e.active.id)
    const item = s.items.find((i) => i.id === id)
    // Touch long-press released without moving: the row's menu, not a drop.
    const touch = touchPoint(e.activatorEvent)
    if (touch) markDragEnd()
    if (touch && Math.hypot(e.delta.x, e.delta.y) < 8 && origin.current) {
      s.restorePlaces(origin.current)
      endDrag()
      setTimeout(() => openRowMenu(id, touch.x, touch.y))
      return
    }
    const into = dropInto(item, e.over ? String(e.over.id) : undefined)
    // Into a row: rows the drag passed over (and pushed down to preview a drop) go back to their places.
    if (into && origin.current) s.restorePlaces(origin.current)
    if (into?.kind === 'session') {
      s.moveItem(id, sessionTasksKey(into.id), Infinity)
      return endDrag()
    }
    if (into?.kind === 'routine') {
      s.taskToRoutine(id, into.container, into.repeat)
      return endDrag()
    }
    if (into?.kind === 'process') {
      s.taskToProcess(id, into.container)
      return endDrag()
    }
    // The row under the pointer at release (the last move may not have caught up with it).
    const target = dropTarget(e)
    if (item && target && origin.current && canHold(item, target.container)) s.placeItem(id, target.container, target.slot, origin.current)
    const dropIn = e.over ? overContainer(String(e.over.id)) : undefined
    if (item && dropIn && canHold(item, dropIn)) s.adaptToContainer(id) // e.g. a goal dropped into a day becomes a task
    else if (origin.current) s.restorePlaces(origin.current) // not droppable there: put it back
    endDrag()
  }

  function onDragCancel() {
    if (origin.current) useStore.getState().restorePlaces(origin.current)
    endDrag()
  }

  function endDrag() {
    origin.current = null
    setDragged(null)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      // Never auto-scroll the week pager sideways mid-drag (it would switch weeks under the finger).
      autoScroll={{ canScroll: (el) => !(el instanceof HTMLElement && 'weekPager' in el.dataset) }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {dragged && (
          <RowView
            item={dragged.item}
            dragging
            className="cursor-grabbing border border-neutral-30 bg-background shadow-md"
            style={{ width: dragged.width }}
          />
        )}
      </DragOverlay>
    </DndContext>
  )
}
