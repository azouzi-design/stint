import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import {
  setDate,
  useDate,
  useNavigationCount,
  useOverlayOpen,
  useRangeLabel,
  useReadNow,
  useScope,
  useVisibleRange,
} from '@/app'
import { useItemsInRange, useProjects, useStint, useToday, type Item } from '@/data'
import { minutesOfDay, monthGridWeeks, monthKeyOf, type DateKey } from '@/lib/dates'
import { snapDown } from '@/lib/time-grid'
import { cardHeightOf, cardSlots } from './capacity'
import { DayCard } from './DayCard'
import { toDesignPx } from './geometry'
import { isDayKey, nextDay } from './navigation'

export type MonthGridProps = {
  /** Called once when an item is clicked. Does nothing until feature 14. */
  readonly onOpenItem?: (date: DateKey, id: string) => void
  /** Called with the day and the current time rounded down to 15 minutes when empty space in a card is clicked. Does nothing until feature 13. */
  readonly onEmptyClick?: (date: DateKey, minute: number) => void
}

/** Days without a list share this one array, so a memoized card does not render again for a new `[]`. */
const NO_ITEMS: readonly Item[] = Object.freeze([])

interface Selection {
  /** The month it belongs to; a selection from another month counts for nothing. */
  readonly from: DateKey
  readonly date: DateKey
  readonly id: string
}

interface PopoverMark {
  readonly from: DateKey
  readonly navigations: number
  /** The view's date when the popover opened, and the day it lists. */
  readonly date: DateKey
  readonly day: DateKey
}

function noop(): void {}

/** The month view: rows of seven day cards, the items that fit in each, `+N items` for the rest and a day popover. */
export function MonthGrid({ onOpenItem = noop, onEmptyClick = noop }: MonthGridProps) {
  const { from } = useVisibleRange()
  const label = useRangeLabel()
  const date = useDate()
  const today = useToday()
  const navigations = useNavigationCount()
  const projects = useProjects()
  const live = useStint()
  const overlayOpen = useOverlayOpen()
  const readNow = useReadNow()

  const weeks = useMemo(() => monthGridWeeks(from), [from])
  const rows = weeks.length
  const gridFrom = weeks[0][0]
  const gridTo = weeks[rows - 1][6]
  const itemsByDate = useItemsInRange(gridFrom, gridTo)
  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects])
  const shownMonth = monthKeyOf(from)

  const areaRef = useRef<HTMLDivElement>(null)
  const hadFocus = useRef(false)
  const [slots, setSlots] = useState(2)
  const [selectionMark, setSelectionMark] = useState<Selection | null>(null)
  const [popoverMark, setPopoverMark] = useState<PopoverMark | null>(null)

  const selection = selectionMark?.from === from ? selectionMark : null
  const openDay =
    popoverMark !== null &&
    popoverMark.from === from &&
    popoverMark.navigations === navigations &&
    (date === popoverMark.date || date === popoverMark.day)
      ? popoverMark.day
      : null
  useScope('day-list', openDay !== null)

  // Callbacks read the latest values here, so their identity never changes and a focus move renders only two cards.
  const latest = useRef({ from, date, navigations, openDay, shownMonth })
  useEffect(() => {
    latest.current = { from, date, navigations, openDay, shownMonth }
  })

  // One measurement for every card: the area's height gives the row height, and the row height gives the slots.
  useLayoutEffect(() => {
    const area = areaRef.current
    if (area === null) return undefined
    const measure = (height: number) => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const next = cardSlots(cardHeightOf(toDesignPx(height, root), rows))
      setSlots((current) => (current === next ? current : next))
    }
    measure(area.clientHeight)
    const observer = new ResizeObserver((entries) => measure(entries[0].contentRect.height))
    observer.observe(area)
    return () => observer.disconnect()
  }, [rows])

  // After the view's date changes while focus was in the grid, focus follows to that day's card.
  useLayoutEffect(() => {
    if (!hadFocus.current) return
    const cell = areaRef.current?.querySelector<HTMLElement>(`[data-day="${CSS.escape(date)}"]`)
    if (cell !== null && cell !== undefined && !cell.contains(document.activeElement)) cell.focus()
  }, [date])

  const select = useCallback(
    (day: DateKey, id: string, button: HTMLButtonElement) => {
      const { from: month, shownMonth: shown } = latest.current
      setSelectionMark({ from: month, date: day, id })
      if (monthKeyOf(day) === shown) setDate(day)
      button.focus()
      onOpenItem(day, id)
    },
    [onOpenItem],
  )

  const handleEmptyClick = useCallback(
    (day: DateKey) => {
      if (monthKeyOf(day) !== latest.current.shownMonth) return
      setSelectionMark(null)
      setDate(day)
      onEmptyClick(day, snapDown(minutesOfDay(readNow()), 15))
    },
    [onEmptyClick, readNow],
  )

  const openPopover = useCallback((day: DateKey) => {
    const { from: month, date: current, navigations: count } = latest.current
    setPopoverMark({ from: month, navigations: count, date: current, day })
  }, [])

  const toggleMore = useCallback(
    (day: DateKey) => {
      if (latest.current.openDay === day) setPopoverMark(null)
      else openPopover(day)
    },
    [openPopover],
  )

  const closePopover = useCallback(() => setPopoverMark(null), [])

  const handleFocus = useCallback(() => {
    hadFocus.current = true
  }, [])

  const handleBlur = useCallback((event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget
    if (next instanceof Node ? !event.currentTarget.contains(next) : event.target.isConnected) hadFocus.current = false
  }, [])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const target = event.target instanceof Element ? event.target : null
      // The day popover is portalled, but React still passes its key events up to this element.
      if (target === null || !event.currentTarget.contains(target)) return
      if (event.key === 'Escape') {
        if (selection !== null && !overlayOpen) {
          event.preventDefault()
          setSelectionMark(null)
        }
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && target instanceof HTMLElement && target.dataset.day !== undefined) {
        event.preventDefault()
        openPopover(target.dataset.day)
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey || !isDayKey(event.key)) return
      event.preventDefault()
      const { date: current, shownMonth: shown } = latest.current
      const next = nextDay(current, event.key, shown, event.repeat)
      if (next !== undefined) setDate(next)
    },
    [openPopover, overlayOpen, selection],
  )

  const liveId = live?.item.id ?? null
  const liveStatus = live === undefined ? undefined : live.item.status === 'paused' ? 'paused' : 'running'

  return (
    <div className="absolute inset-0">
      <div
        ref={areaRef}
        role="grid"
        aria-label={label}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="h-full overflow-x-hidden overflow-y-auto bg-muted"
      >
        <div
          className="grid h-full gap-(--month-gap)"
          style={{ gridTemplateRows: `repeat(${rows}, minmax(var(--month-card-min), 1fr))` }}
        >
          {weeks.map((week) => (
            <div key={week[0]} role="row" className="grid min-w-0 grid-cols-7 gap-(--month-gap)">
              {week.map((day) => (
                <DayCard
                  key={day}
                  date={day}
                  items={itemsByDate.get(day) ?? NO_ITEMS}
                  slots={slots}
                  inMonth={monthKeyOf(day) === shownMonth}
                  isToday={day === today}
                  isFocused={day === date}
                  open={day === openDay}
                  selectedId={selection?.date === day ? selection.id : null}
                  projects={projectMap}
                  liveId={liveId}
                  liveStatus={liveStatus}
                  onSelect={select}
                  onEmptyClick={handleEmptyClick}
                  onToggleMore={toggleMore}
                  onPopoverClose={closePopover}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

