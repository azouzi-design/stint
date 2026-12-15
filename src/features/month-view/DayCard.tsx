import { memo, useCallback, type MouseEvent } from 'react'
import type { Item, Project } from '@/data'
import type { LiveState } from '@/lib/calendar-item'
import { dayFullLabel, dayOfMonth, type DateKey } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Calendar1Icon } from '@/ui/icons/Calendar1Icon'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { PopupShell } from '@/ui/PopupShell'
import { fitDay } from './capacity'
import { DayPopover } from './DayPopover'
import { ItemRow } from './ItemRow'
import { dayCellLabel, moreLabel, moreText } from './labels'

export type DayCardProps = {
  readonly date: DateKey
  /** The day's items in day order. */
  readonly items: readonly Item[]
  /** How many rows fit in a card; the same for every card in the grid. */
  readonly slots: number
  /** False for a day of the previous or next month, drawn greyed. */
  readonly inMonth: boolean
  readonly isToday: boolean
  /** The view's date: the card that is the grid's one Tab stop. */
  readonly isFocused: boolean
  /** True while this card's day popover is open. */
  readonly open: boolean
  readonly selectedId: string | null
  readonly projects: ReadonlyMap<string, Project>
  readonly liveId: string | null
  readonly liveStatus: LiveState
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
  readonly onEmptyClick: (date: DateKey, point: { readonly x: number; readonly y: number }) => void
  readonly onToggleMore: (date: DateKey) => void
  readonly onPopoverClose: () => void
}

/** One day of the month: its number, the rows that fit and `+N items` for the rest. The day popover hangs off it. */
export const DayCard = memo(function DayCard({
  date,
  items,
  slots,
  inMonth,
  isToday,
  isFocused,
  open,
  selectedId,
  projects,
  liveId,
  liveStatus,
  onSelect,
  onEmptyClick,
  onToggleMore,
  onPopoverClose,
}: DayCardProps) {
  const { shown, more } = fitDay(items.length, slots)
  const handleClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (event.target instanceof Element && event.target.closest('button') !== null) return
      onEmptyClick(date, { x: event.clientX, y: event.clientY })
    },
    [date, onEmptyClick],
  )
  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) onPopoverClose()
    },
    [onPopoverClose],
  )

  const cell = (
    <div
      role="gridcell"
      data-day={date}
      tabIndex={isFocused ? 0 : -1}
      aria-label={dayCellLabel(date, isToday, items.length)}
      aria-current={isToday ? 'date' : undefined}
      aria-haspopup="dialog"
      aria-expanded={open ? true : undefined}
      onClick={handleClick}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-12 outline-hidden focus-visible:shadow-focus',
        inMonth ? 'bg-background' : 'bg-subtle',
      )}
    >
      <div className="flex h-(--month-card-header) shrink-0 items-center px-16">
        <span
          className={cn(
            'text-12 font-medium',
            isToday && 'rounded-4 bg-inverse px-4 py-1 text-inverse-foreground',
            !isToday && (inMonth ? 'text-foreground' : 'text-muted-foreground'),
          )}
        >
          {dayOfMonth(date)}
        </span>
      </div>
      <ul className={cn('m-0 flex list-none flex-col gap-2 px-3 pt-0 pb-4', !inMonth && 'opacity-60')}>
        {items.slice(0, shown).map((item) => (
          <li key={item.id} className="h-20">
            <ItemRow
              item={item}
              date={date}
              projects={projects}
              selected={selectedId === item.id}
              liveId={liveId}
              liveStatus={liveStatus}
              tabIndex={-1}
              onSelect={onSelect}
            />
          </li>
        ))}
        {more > 0 && (
          <li className="h-20">
            <button
              type="button"
              data-more=""
              tabIndex={-1}
              aria-label={moreLabel(date, items.length)}
              onClick={() => onToggleMore(date)}
              className="flex h-full w-full items-center rounded-4 bg-muted px-4 text-left text-13 text-foreground-tertiary outline-hidden focus-visible:shadow-focus"
            >
              <span className="min-w-0 flex-1 truncate">{moreText(more)}</span>
            </button>
          </li>
        )}
      </ul>
    </div>
  )

  return (
    <PopupShell
      open={open}
      onOpenChange={handleOpenChange}
      anchor={cell}
      icon={<Calendar1Icon />}
      title={dayFullLabel(date)}
      closeIcon={<CrossLargeIcon />}
      width="sm"
      side="right"
      align="start"
      initialFocus="[data-popover-first] button"
      keepOpenOn="[data-more]"
    >
      {open ? (
        <DayPopover
          date={date}
          items={items}
          projects={projects}
          selectedId={selectedId}
          liveId={liveId}
          liveStatus={liveStatus}
          onSelect={onSelect}
        />
      ) : undefined}
    </PopupShell>
  )
})
