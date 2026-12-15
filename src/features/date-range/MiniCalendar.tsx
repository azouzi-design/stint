import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { monthKeyOf, type DateKey } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { isSupportedDate } from '@/app'
import { IconButton } from '@/ui/IconButton'
import { ChevronLeftIcon, ChevronRightIcon } from '@/ui/icons'
import {
  bandPlace,
  calendarWeeks,
  dayButtonLabel,
  formatMonthTitle,
  isCalendarKey,
  moveDay,
  shiftMonth,
  type MonthKey,
} from './mini-calendar'

const WEEKDAYS = [
  { short: 'M', name: 'Monday' },
  { short: 'T', name: 'Tuesday' },
  { short: 'W', name: 'Wednesday' },
  { short: 'T', name: 'Thursday' },
  { short: 'F', name: 'Friday' },
  { short: 'S', name: 'Saturday' },
  { short: 'S', name: 'Sunday' },
] as const

export type MiniCalendarProps = {
  /** The view's date: the month shown on open, and focus starts here. */
  readonly date: DateKey
  /** The days the view shows, drawn as a band. */
  readonly range: { readonly from: DateKey; readonly to: DateKey }
  readonly today: DateKey
  /** Counts Today presses: each one starts browsing again from the view's date, even when that date did not change. */
  readonly todayJumps: number
  /** A day was picked by click, Enter or Space. */
  readonly onPick: (day: DateKey) => void
}

type Browse = {
  readonly forDate: DateKey
  readonly forJump: number
  readonly month: MonthKey
  readonly focus: DateKey
}

const browseFrom = (date: DateKey, jump: number): Browse => ({ forDate: date, forJump: jump, month: monthKeyOf(date), focus: date })

/** A month of days to jump to. The arrows and keys browse months without moving the view; only a pick does. */
export function MiniCalendar({ date, range, today, todayJumps, onPick }: MiniCalendarProps) {
  const titleId = useId()
  const gridRef = useRef<HTMLDivElement>(null)
  const focusAfterMove = useRef(false)
  // Browsing state belongs to one view date and one Today press: a new date or a Today press starts it again.
  const [stored, setBrowse] = useState<Browse>(() => browseFrom(date, todayJumps))
  const browse = stored.forDate === date && stored.forJump === todayJumps ? stored : browseFrom(date, todayJumps)
  const weeks = calendarWeeks(browse.month)
  const shown = weeks.flat()
  const tabStop = shown.includes(browse.focus) ? browse.focus : `${browse.month}-01`
  const previous = shiftMonth(browse.month, -1)
  const next = shiftMonth(browse.month, 1)
  const atStart = previous === undefined
  const atEnd = next === undefined

  const dayButton = (day: DateKey) => gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${day}"]`)

  useEffect(() => {
    if (focusAfterMove.current) {
      focusAfterMove.current = false
      dayButton(tabStop)?.focus()
    }
  }, [tabStop])

  // A jump that swaps the month (T) removes the focused day; bring focus back to the new date instead of the page.
  useEffect(() => {
    const active = document.activeElement
    if (active === null || active === document.body) dayButton(date)?.focus()
  }, [date, todayJumps])

  // An arrow that reaches the edge disables itself while it has focus; hand focus to the day grid instead of the page.
  useEffect(() => {
    const active = document.activeElement
    const lost = active === null || active === document.body || (active instanceof HTMLButtonElement && active.disabled)
    if (lost) dayButton(tabStop)?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when an arrow becomes unavailable
  }, [atStart, atEnd])

  const showMonth = (month: MonthKey | undefined) => {
    if (month !== undefined) setBrowse({ ...browse, month })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isCalendarKey(event.key) || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const target = moveDay(tabStop, event.key)
    if (target === undefined) return
    focusAfterMove.current = true
    setBrowse({ forDate: date, forJump: todayJumps, month: monthKeyOf(target), focus: target })
  }

  return (
    <div className="flex flex-col rounded-12 border border-border bg-background p-6 shadow-sm">
      <div className="flex h-36 items-center gap-2">
        <h3 id={titleId} aria-live="polite" className="min-w-0 flex-1 truncate pl-6 text-13 font-medium">
          {formatMonthTitle(browse.month)}
        </h3>
        <IconButton
          variant="ghost"
          aria-label="Previous month"
          icon={<ChevronLeftIcon />}
          disabled={atStart}
          onClick={() => showMonth(previous)}
        />
        <IconButton
          variant="ghost"
          aria-label="Next month"
          icon={<ChevronRightIcon />}
          disabled={atEnd}
          onClick={() => showMonth(next)}
        />
      </div>
      <div ref={gridRef} role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} className="flex flex-col gap-2">
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((weekday) => (
            <div
              key={weekday.name}
              role="columnheader"
              className="flex h-24 items-center justify-center text-12 font-medium text-foreground-tertiary"
            >
              <abbr title={weekday.name} aria-hidden className="no-underline">
                {weekday.short}
              </abbr>
              <span className="sr-only">{weekday.name}</span>
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} role="row" className="grid grid-cols-7">
            {week.map((day) => {
              const band = bandPlace(day, range)
              const isToday = day === today
              const inMonth = monthKeyOf(day) === browse.month
              return (
                <div
                  key={day}
                  role="gridcell"
                  aria-selected={band.inside}
                  className={cn(band.inside && 'bg-muted', band.start && 'rounded-s-8', band.end && 'rounded-e-8')}
                >
                  <button
                    type="button"
                    data-day={day}
                    tabIndex={day === tabStop ? 0 : -1}
                    disabled={!isSupportedDate(day)}
                    aria-label={dayButtonLabel(day, today)}
                    aria-current={isToday ? 'date' : undefined}
                    onClick={() => onPick(day)}
                    onFocus={() => {
                      if (day !== browse.focus) setBrowse({ ...browse, focus: day })
                    }}
                    className={cn(
                      'relative flex h-28 w-full items-center justify-center rounded-8 text-12 font-medium tabular-nums',
                      'transition-colors duration-100 outline-hidden select-none focus-visible:z-10 focus-visible:shadow-focus',
                      isToday
                        ? 'bg-inverse text-inverse-foreground hover:bg-inverse-hover'
                        : cn('hover:bg-border disabled:pointer-events-none disabled:opacity-40', inMonth ? 'text-foreground' : 'text-foreground-tertiary'),
                    )}
                  >
                    {Number(day.slice(8, 10))}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
