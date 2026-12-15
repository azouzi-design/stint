import { memo, useCallback, useMemo, type MouseEvent } from 'react'
import type { Item, Project } from '@/data'
import { calendarItemView, itemAccessibleName } from '@/lib/calendar-item'
import { dayFullLabel, type DateKey } from '@/lib/dates'
import { GRID, DAY_HEIGHT, rem, snapDown, yToMinute } from '@/lib/time-grid'
import { CalendarBlock, CalendarRow, ItemIcon } from '@/ui/calendar-item'
import { layoutDay, layoutEntries } from './layout'

export type DayColumnProps = {
  readonly date: DateKey
  /** The day's items in day order. */
  readonly items: readonly Item[]
  readonly projects: ReadonlyMap<string, Project>
  /** The live Stint on this day: its id, the minute its block is drawn to, and whether it is running or paused. */
  readonly liveId: string | null
  readonly liveEndMin: number
  readonly liveStatus: 'running' | 'paused' | undefined
  readonly selectedId: string | null
  /** The id of this column's Tab stop; `COLUMN_ENTRY` when it is the empty column itself. */
  readonly entryId: string | null
  readonly maxLevel: number
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
  readonly onEmptyClick: (date: DateKey, minute: number, point: { readonly x: number; readonly y: number }) => void
}

/** The entry id of an empty column. */
export const COLUMN_ENTRY = '\0column'

/** The body of one day: its items placed by the layout, and the click that reports an empty spot. */
export const DayColumn = memo(function DayColumn({
  date,
  items,
  projects,
  liveId,
  liveEndMin,
  liveStatus,
  selectedId,
  entryId,
  maxLevel,
  onSelect,
  onEmptyClick,
}: DayColumnProps) {
  const placed = useMemo(
    () =>
      new Map(
        layoutDay(layoutEntries(items, liveId === null ? undefined : { id: liveId, endMin: liveEndMin })).map((p) => [
          p.key,
          p,
        ]),
      ),
    [items, liveId, liveEndMin],
  )
  const shown = items.filter((item) => placed.has(item.id))
  const handleClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (event.target instanceof Element && event.target.closest('button') !== null) return
      const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 14
      const y = (event.clientY - event.currentTarget.getBoundingClientRect().top) / scale
      onEmptyClick(date, snapDown(yToMinute(y), 15), { x: event.clientX, y: event.clientY })
    },
    [date, onEmptyClick],
  )
  const empty = shown.length === 0
  return (
    <div
      role="group"
      aria-label={empty ? `${dayFullLabel(date)}, no items` : dayFullLabel(date)}
      data-column={date}
      tabIndex={empty && entryId === COLUMN_ENTRY ? 0 : -1}
      onClick={handleClick}
      className="relative min-w-0 border-l border-border outline-hidden focus-visible:shadow-focus"
      style={{ height: rem(DAY_HEIGHT) }}
    >
      <ul className="m-0 list-none p-0">
        {shown.map((item) => {
          const box = placed.get(item.id)
          if (box === undefined) return null
          const view = calendarItemView(item, projects)
          const project = item.projectId === null ? undefined : projects.get(item.projectId)
          const projectName = project === undefined || project.deleted ? undefined : project.name
          const live = item.id === liveId ? liveStatus : undefined
          const common = {
            icon: <ItemIcon icon={view.icon} />,
            title: view.title,
            isUntitled: view.isUntitled,
            tint: view.tint,
            selected: selectedId === item.id,
            tabIndex: entryId === item.id ? 0 : -1,
            'aria-label': itemAccessibleName(item, projectName, live),
            'aria-current': selectedId === item.id ? ('true' as const) : undefined,
            'data-item': item.id,
            onClick: (event: MouseEvent<HTMLButtonElement>) => onSelect(date, item.id, event.currentTarget),
          }
          return (
            <li
              key={item.id}
              className="absolute"
              style={{
                top: rem(box.top),
                height: rem(box.height),
                left: rem(3 + Math.min(box.level, maxLevel) * GRID.indent),
                right: rem(2),
                zIndex: box.order + 1,
              }}
            >
              {view.kind === 'block' ? (
                <CalendarBlock {...common} />
              ) : (
                <CalendarRow {...common} bodyLine={view.bodyLine} />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
})
