import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react'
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
import { useItemsInRange, useProjects, useStintTaskCounts, useToday, type Item } from '@/data'
import type { DragOutcome } from '@/lib/drag'
import { applyDrop, DragLayer } from '@/ui/drag'
import type { CreateRequest, RevealTarget } from '@/lib/create-request'
import type { AnchorGetter } from '@/lib/item-anchor'
import { minutesOfDay, monthGridWeeks, monthKeyOf, type DateKey } from '@/lib/dates'
import { snapDown } from '@/lib/time-grid'
import { cardHeightOf, cardSlots, fitDay } from './capacity'
import { DayCard } from './DayCard'
import { toDesignPx } from './geometry'
import { isDayKey, nextDay } from './navigation'

export type MonthGridProps = {
  /** Called once when an item is clicked, with a way to find the element a popup sits beside. */
  readonly onOpenItem?: (date: DateKey, id: string, getAnchor: AnchorGetter) => void
  /** Called with the day, the current time rounded down to 15 minutes and the pointer when empty space in a card of the shown month is clicked (the create menu, spec 0009). */
  readonly onEmptyClick?: (request: CreateRequest) => void
  /** A new item to select, focus and open once it is in the grid's items. */
  readonly reveal?: RevealTarget
  /** Called once `reveal` has been acted on, so the owner can clear it. */
  readonly onRevealed?: () => void
  /** Called when a press on an item turns into a drag, so an open popup can close. */
  readonly onDragStart?: () => void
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
export function MonthGrid({ onOpenItem = noop, onEmptyClick = noop, reveal, onRevealed = noop, onDragStart }: MonthGridProps) {
  const { from } = useVisibleRange()
  const label = useRangeLabel()
  const date = useDate()
  const today = useToday()
  const navigations = useNavigationCount()
  const projects = useProjects()
  const stintCounts = useStintTaskCounts()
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
  // Forget a popover once it stops applying, or coming back to its date would open it again. `onOpenChange` cannot be
  // relied on: a press outside can change the date before Radix reports it, and a closed popover reports nothing.
  if (popoverMark !== null && openDay === null) setPopoverMark(null)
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

  // The item's row when its card shows it, else the card. A pick from the day popover always sits beside the card.
  const anchorFor = useCallback(
    (day: DateKey, id: string, cardOnly: boolean): AnchorGetter =>
      (other) => {
        const card = (date: DateKey) =>
          areaRef.current?.querySelector<HTMLElement>(`[data-day="${CSS.escape(date)}"]`) ?? null
        const row = (date: DateKey, item: string) =>
          card(date)?.querySelector<HTMLElement>(`[data-item="${CSS.escape(item)}"]`) ?? null
        if (other !== undefined) return row(other.date, other.id) ?? card(day)
        return (cardOnly ? null : row(day, id)) ?? card(day)
      },
    [],
  )

  const select = useCallback(
    (day: DateKey, id: string, button: HTMLButtonElement) => {
      const { from: month, shownMonth: shown } = latest.current
      setSelectionMark({ from: month, date: day, id })
      if (monthKeyOf(day) === shown) setDate(day)
      button.focus()
      // A row outside the grid is in the day popover, which closes so the item's popup can sit beside the card.
      const fromPopover = areaRef.current?.contains(button) !== true
      if (fromPopover) setPopoverMark(null)
      onOpenItem(day, id, anchorFor(day, id, fromPopover))
    },
    [anchorFor, onOpenItem],
  )

  const handleEmptyClick = useCallback(
    (day: DateKey, point: CreateRequest['point']) => {
      if (monthKeyOf(day) !== latest.current.shownMonth) return
      setSelectionMark(null)
      setDate(day)
      onEmptyClick({ date: day, minute: snapDown(minutesOfDay(readNow()), 15), point })
    },
    [onEmptyClick, readNow],
  )

  // A new item from the create menu: once it is in the grid's items, select it (here, while rendering), then make its
  // day the view's date and open it (in the effect). Focus goes to its row when the card shows it, else to the day card
  // (it is counted in `+N items`). A passive effect, so a closing modal menu has dropped its focus trap by then.
  const revealIndex = reveal === undefined ? -1 : (itemsByDate.get(reveal.date) ?? NO_ITEMS).findIndex((item) => item.id === reveal.id)
  const [selectedReveal, setSelectedReveal] = useState<RevealTarget | undefined>(undefined)
  if (reveal !== undefined && revealIndex !== -1 && selectedReveal !== reveal) {
    setSelectedReveal(reveal)
    setSelectionMark({ from, date: reveal.date, id: reveal.id })
  }
  const openedReveal = useRef<RevealTarget | null>(null)
  useEffect(() => {
    if (reveal === undefined || revealIndex === -1 || openedReveal.current === reveal) return
    openedReveal.current = reveal
    if (monthKeyOf(reveal.date) === latest.current.shownMonth) setDate(reveal.date)
    const count = (itemsByDate.get(reveal.date) ?? NO_ITEMS).length
    const card = areaRef.current?.querySelector<HTMLElement>(`[data-day="${CSS.escape(reveal.date)}"]`) ?? null
    const row = card?.querySelector<HTMLElement>(`[data-item="${CSS.escape(reveal.id)}"]`) ?? null
    const target = revealIndex < fitDay(count, slots).shown ? row : card
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
    if (reveal.open !== false) onOpenItem(reveal.date, reveal.id, anchorFor(reveal.date, reveal.id, false))
    onRevealed()
  }, [anchorFor, itemsByDate, onOpenItem, onRevealed, reveal, revealIndex, slots])

  // A moved item is selected and focused on its new card once it is drawn there (when the card has room for its row).
  const landed = useRef<{ readonly date: DateKey; readonly id: string } | null>(null)
  useEffect(() => {
    const target = landed.current
    if (target === null) return
    const row = areaRef.current?.querySelector<HTMLElement>(
      `[data-day="${CSS.escape(target.date)}"] [data-item="${CSS.escape(target.id)}"]`,
    )
    landed.current = null
    row?.focus({ preventScroll: true })
  })

  const handleDrag = useCallback(
    (outcome: Exclude<DragOutcome, { kind: 'click' }>) => {
      const landedRef = applyDrop(outcome, true)
      if (landedRef === undefined) return
      landed.current = landedRef
      setSelectionMark({ from: latest.current.from, date: landedRef.date, id: landedRef.id })
    },
    [],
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

  // A right click on a row selects and focuses it (no popup) before the context menu shows.
  const handleContextMenu = useCallback((event: MouseEvent<HTMLElement>) => {
    const target = event.target instanceof Element ? event.target : null
    const item = target?.closest<HTMLElement>('[data-item]')
    const card = target?.closest<HTMLElement>('[data-day]')
    if (item === null || item === undefined || card === null || card === undefined) return
    setSelectionMark({ from: latest.current.from, date: card.dataset.day ?? '', id: item.dataset.item ?? '' })
    item.focus({ preventScroll: true })
  }, [])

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

  return (
    <div className="absolute inset-0">
      <div
        ref={areaRef}
        role="grid"
        aria-label={label}
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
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
                  stintCounts={stintCounts}
                  onSelect={select}
                  onEmptyClick={handleEmptyClick}
                  onToggleMore={toggleMore}
                  onPopoverClose={closePopover}
                />
              ))}
            </div>
          ))}
        </div>
        <DragLayer kind="month" bodyRef={areaRef} scrollRef={areaRef} onFinish={handleDrag} onStart={onDragStart} />
      </div>
    </div>
  )
}

