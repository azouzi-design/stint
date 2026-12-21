import { useEffect, type RefObject } from 'react'
import { useItem, useProjects, type Item } from '@/data'
import { calendarItemView } from '@/lib/calendar-item'
import { formatMinutes } from '@/lib/dates'
import type { DragOutcome } from '@/lib/drag'
import { GRID, minuteToY, rem } from '@/lib/time-grid'
import { useDragController, type DragView } from '@/lib/use-drag-controller'
import { CalendarBlock, CalendarRow, ItemIcon } from '@/ui/calendar-item'

export type DragLayerProps = {
  readonly kind: 'week' | 'month'
  readonly bodyRef: RefObject<HTMLElement | null>
  readonly scrollRef: RefObject<HTMLElement | null>
  readonly onFinish: (outcome: Exclude<DragOutcome, { kind: 'click' }>) => void
  readonly onStart?: () => void
}

/** The height of an item's block or row in design px, and whether it is a block. */
function previewSize(item: Item, startMin: number, endMin: number | null): { readonly height: number; readonly block: boolean } {
  const block = item.type === 'event' || (item.type === 'stint' && item.endMin !== null)
  if (block) return { block, height: Math.max(GRID.title, minuteToY(endMin ?? startMin + 60) - minuteToY(startMin)) }
  return { block, height: item.type === 'note' ? GRID.note : GRID.row }
}

function Preview({ view }: { readonly view: DragView }) {
  const { state } = view
  const projects = useProjects()
  const item = useItem(state.kind === 'idle' ? '' : state.press.ref.id)
  if ((state.kind !== 'dragging' && state.kind !== 'resizing') || item === undefined) return null
  const { press } = state
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const itemView = calendarItemView(item, projectMap)
  const length = press.lengthMin
  const month = press.keepTime
  const start = state.kind === 'dragging' ? state.startMin : press.startMin
  const end = state.kind === 'resizing' ? state.endMin : length === null ? null : start + length
  const { block, height } = previewSize(item, start, end)
  const label = end === null || !block ? formatMinutes(start) : `${formatMinutes(start)} – ${formatMinutes(end)}`
  const common = {
    icon: <ItemIcon icon={itemView.icon} />,
    title: itemView.title,
    isUntitled: itemView.isUntitled,
    tint: itemView.tint,
    tabIndex: -1,
    'aria-hidden': true,
  }
  const body = block ? <CalendarBlock {...common} /> : <CalendarRow {...common} bodyLine={itemView.bodyLine} />
  const frame = (
    <div className="relative h-full w-full rounded-4 shadow-overlay">
      {body}
      {!month && (
        <span className="absolute top-3 right-4 text-12 leading-14 text-foreground-secondary tabular-nums">{label}</span>
      )}
    </div>
  )
  if (month) {
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed z-50"
        style={{ left: view.pointer.x - view.grab.dx, top: view.pointer.y - view.grab.dy, width: view.grab.width, height: rem(GRID.row) }}
      >
        {frame}
      </div>
    )
  }
  if (view.rect === null) return null
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-50"
      style={{
        left: view.rect.left,
        width: view.rect.width,
        top: `calc(${view.rect.top}px + ${rem(minuteToY(start))})`,
        height: rem(height),
        paddingLeft: rem(3),
        paddingRight: rem(2),
      }}
    >
      {frame}
    </div>
  )
}

/** Marks the pressed item and the target card with data attributes, so no column or card renders for it. */
function useMarks(kind: DragLayerProps['kind'], bodyRef: DragLayerProps['bodyRef'], view: DragView) {
  const { state } = view
  const dragged = state.kind === 'dragging' || state.kind === 'resizing' ? state.press.ref : null
  const over = state.kind === 'dragging' ? state.overDate : null
  const dropKey = kind === 'week' ? 'column' : 'day'
  useEffect(() => {
    const body = bodyRef.current
    if (body === null || dragged === null) return undefined
    const item = body.querySelector(`[data-${dropKey}="${CSS.escape(dragged.date)}"] [data-item="${CSS.escape(dragged.id)}"]`)
    item?.setAttribute('data-dragging', '')
    return () => item?.removeAttribute('data-dragging')
  }, [bodyRef, dragged?.date, dragged?.id, dropKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const body = bodyRef.current
    if (body === null || kind !== 'month' || over === null) return undefined
    const card = body.querySelector(`[data-day="${CSS.escape(over)}"]`)
    card?.setAttribute('data-drop-target', '')
    return () => card?.removeAttribute('data-drop-target')
  }, [bodyRef, kind, over])
}

/**
 * The one component that holds a drag's state (spec 0015): it draws the preview or the resized block and marks the
 * items and cards through the DOM, so a pointer move renders nothing else.
 */
export function DragLayer({ kind, bodyRef, scrollRef, onFinish, onStart }: DragLayerProps) {
  const view = useDragController({
    bodyRef,
    scrollRef,
    dropSelector: kind === 'week' ? '[data-column]' : '[data-day]',
    dropKey: kind === 'week' ? 'column' : 'day',
    keepTime: kind === 'month',
    topInset: kind === 'week' ? GRID.header : 0,
    onFinish,
    onStart,
  })
  useMarks(kind, bodyRef, view)
  return <Preview view={view} />
}
