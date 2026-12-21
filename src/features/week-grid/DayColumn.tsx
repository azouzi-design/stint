import { memo, useCallback, useMemo, type MouseEvent } from 'react'
import { setRoutineDone, updateTask, type Item, type Project, type TaskCounts } from '@/data'
import { calendarItemView, dragFacts, itemAccessibleName, rowFacts, stintFacts, type StintFacts } from '@/lib/calendar-item'
import { dayFullLabel, type DateKey } from '@/lib/dates'
import { GRID, DAY_HEIGHT, rem, showsBlockChips, snapDown, yToMinute } from '@/lib/time-grid'
import { CalendarBlock, CalendarRow, ItemIcon, RowCheckbox, RowTrailing } from '@/ui/calendar-item'
import { HourglassIcon } from '@/ui/icons/HourglassIcon'
import { SquareCheckIcon } from '@/ui/icons/SquareCheckIcon'
import { MetaChip } from '@/ui/MetaChip'
import { Ratio } from '@/ui/Ratio'
import { StintMark } from '@/ui/StintMark'
import { layoutDay, layoutEntries } from './layout'

export type DayColumnProps = {
  readonly date: DateKey
  /** The day's items in day order. */
  readonly items: readonly Item[]
  readonly projects: ReadonlyMap<string, Project>
  /** The live Stint on this day: its id and the minute its block is drawn to. */
  readonly liveId: string | null
  readonly liveEndMin: number
  /** The live Stint's focused minutes now, and its timecap (null with none). */
  readonly liveFocusedMin: number | undefined
  readonly livePlannedMin: number | null
  /** The task counts of this day's Stints, by id. */
  readonly stintCounts: Readonly<Record<string, TaskCounts>>
  readonly selectedId: string | null
  /** The id of this column's Tab stop; `COLUMN_ENTRY` when it is the empty column itself. */
  readonly entryId: string | null
  readonly maxLevel: number
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
  readonly onEmptyClick: (date: DateKey, minute: number, point: { readonly x: number; readonly y: number }) => void
}

/** The entry id of an empty column. */
export const COLUMN_ENTRY = '\0column'

/** The focused time and tasks chips at the bottom of a Stint block; undefined when there is neither. */
function stintChips({ tone, focusedLabel, tasksLabel }: StintFacts) {
  if (focusedLabel === undefined && tasksLabel === undefined) return undefined
  const chipTone = tone === 'running' ? 'inverse' : 'default'
  return (
    <>
      {focusedLabel !== undefined && (
        <MetaChip tone={chipTone} icon={<HourglassIcon size={12} filled />}>
          <Ratio value={focusedLabel} tone={chipTone} />
        </MetaChip>
      )}
      {tasksLabel !== undefined && (
        <MetaChip tone={chipTone} icon={<SquareCheckIcon size={12} />}>
          <Ratio value={tasksLabel} tone={chipTone} />
        </MetaChip>
      )}
    </>
  )
}

/** The body of one day: its items placed by the layout, and the click that reports an empty spot. */
export const DayColumn = memo(function DayColumn({
  date,
  items,
  projects,
  liveId,
  liveEndMin,
  liveFocusedMin,
  livePlannedMin,
  stintCounts,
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
          const facts =
            item.type === 'stint'
              ? stintFacts(
                  item,
                  stintCounts[item.id],
                  item.id === liveId && liveFocusedMin !== undefined
                    ? { focusedMin: liveFocusedMin, plannedMin: livePlannedMin }
                    : undefined,
                )
              : undefined
          const common = {
            // Figma draws a finished Stint's mark darker than the other item icons.
            icon:
              facts?.tone === 'default' ? (
                <StintMark size={14} className="text-foreground-secondary" />
              ) : (
                <ItemIcon icon={view.icon} />
              ),
            tone: facts?.tone,
            titlePrefix: facts?.tone === 'paused' ? '(paused) ' : undefined,
            title: view.title,
            isUntitled: view.isUntitled,
            tint: view.tint,
            selected: selectedId === item.id,
            tabIndex: entryId === item.id ? 0 : -1,
            'aria-label': itemAccessibleName(item, projectName, facts),
            'aria-current': selectedId === item.id ? ('true' as const) : undefined,
            'data-item': item.id,
            ...dragFacts(item),
            onClick: (event: MouseEvent<HTMLButtonElement>) => onSelect(date, item.id, event.currentTarget),
          }
          const row = rowFacts(item)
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
                <CalendarBlock
                  {...common}
                  chips={facts !== undefined && showsBlockChips(box.height) ? stintChips(facts) : undefined}
                  resizable={dragFacts(item)['data-resizable'] === 'true'}
                />
              ) : (
                <CalendarRow
                  {...common}
                  bodyLine={view.bodyLine}
                  done={row.done}
                  checkbox={
                    row.check !== undefined && (
                      <RowCheckbox
                        checked={row.check === 'done'}
                        label={`Done: ${view.isUntitled ? 'untitled' : view.title}`}
                        onCheckedChange={(done) =>
                          item.type === 'routine' ? setRoutineDone(item.id, done) : updateTask(item.id, { done })
                        }
                      />
                    )
                  }
                  trailing={
                    (row.chips.length > 0 || row.timeLabel !== undefined) && (
                      <RowTrailing chips={row.chips} timeLabel={row.timeLabel} tint={view.tint} />
                    )
                  }
                />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
})
