import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { step, useNowFor, useOverlayOpen, useRangeLabel, useVisibleRange } from '@/app'
import {
  focusedMinutes,
  liveEndMin,
  timeUpInstant,
  startMinOf,
  useItemsInRange,
  useProjects,
  useStint,
  useStintTaskCounts,
  useToday,
  type LiveStint,
  type TaskCounts,
} from '@/data'
import type { CreateRequest, RevealTarget } from '@/lib/create-request'
import type { AnchorGetter } from '@/lib/item-anchor'
import { addDaysToKey, eachDateKey, type DateKey } from '@/lib/dates'
import type { DragOutcome } from '@/lib/drag'
import { DAY_HEIGHT, GRID, rem } from '@/lib/time-grid'
import { cn } from '@/lib/utils'
import { applyDrop, DragLayer } from '@/ui/drag'
import { COLUMN_ENTRY, DayColumn } from './DayColumn'
import { keyboardMove } from './keyboard-move'
import { dayHeaderLabel } from './labels'
import { entryPosition, nearestInColumn, nextFocus, type NavColumn, type NavKey, type NavPosition } from './navigation'
import { HourGutter, InitialScroll, NowLine } from './NowLine'

export type WeekGridProps = {
  /** Called once when an item is clicked or opened with the keyboard, with a way to find the element a popup sits beside. */
  readonly onOpenItem?: (date: DateKey, id: string, getAnchor: AnchorGetter) => void
  /** Called with the day, the 15 minute slot and the pointer of a click on an empty spot (the create menu, spec 0009). */
  readonly onEmptyClick?: (request: CreateRequest) => void
  /** A new item to select, focus and open once it is in this week's items. */
  readonly reveal?: RevealTarget
  /** Called once `reveal` has been acted on, so the owner can clear it. */
  readonly onRevealed?: () => void
  /** Called when a press on an item turns into a drag, so an open popup can close. */
  readonly onDragStart?: () => void
}

const NAV_KEYS: readonly string[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
const COLUMNS_TEMPLATE = `${rem(GRID.gutter)} repeat(7, minmax(0, 1fr))`

const isNavKey = (key: string): key is NavKey => NAV_KEYS.includes(key)

interface WeekMark extends NavPosition {
  /** The week it belongs to; a mark from another week counts for nothing. */
  readonly from: DateKey
}

/** Where focus should land once a new week has rendered. */
type FocusIntent = { readonly edge: 'first' | 'last'; readonly top: number } | 'entry'

function noop(): void {}

const NO_COUNTS: Readonly<Record<string, TaskCounts>> = Object.freeze({})

/** The live Stint's column wrapper: the only one that reads the minute clock. */
function LiveColumn(
  props: Omit<React.ComponentProps<typeof DayColumn>, 'liveEndMin' | 'liveFocusedMin' | 'livePlannedMin'> & {
    readonly live: LiveStint
  },
) {
  const { live, ...rest } = props
  const now = useNowFor(live.clock, timeUpInstant(live.clock))
  return (
    <DayColumn
      {...rest}
      liveEndMin={liveEndMin(live.item, live.clock, now)}
      liveFocusedMin={focusedMinutes(live.clock, now)}
      livePlannedMin={live.clock.plannedMin}
    />
  )
}

/** The week view: seven day columns on a 24 hour grid, items at their time, a now line, one Tab stop with arrow keys inside. */
export function WeekGrid({ onOpenItem = noop, onEmptyClick = noop, reveal, onRevealed = noop, onDragStart }: WeekGridProps) {
  const { from, to } = useVisibleRange()
  const label = useRangeLabel()
  const today = useToday()
  const projects = useProjects()
  const live = useStint()
  const overlayOpen = useOverlayOpen()
  const itemsByDate = useItemsInRange(from, to)
  const dates = useMemo(() => eachDateKey(from, to), [from, to])
  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects])

  const taskCounts = useStintTaskCounts()
  // One plain record per day holding only its own Stints, so a minute tick leaves the other columns memoized.
  const countsByDate = useMemo(
    () =>
      new Map(
        dates.map((date) => [
          date,
          Object.fromEntries(
            (itemsByDate.get(date) ?? []).flatMap((item) => {
              const counts = item.type === 'stint' ? taskCounts.get(item.id) : undefined
              return counts === undefined ? [] : [[item.id, counts] as const]
            }),
          ),
        ]),
      ),
    [dates, itemsByDate, taskCounts],
  )

  const scrollRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [selectedMark, setSelectedMark] = useState<WeekMark | null>(null)
  const [focusedMark, setFocusedMark] = useState<WeekMark | null>(null)
  const [maxLevel, setMaxLevel] = useState<number>(GRID.maxLevels)
  const intent = useRef<FocusIntent | null>(null)
  const hadFocus = useRef(false)

  const selected = selectedMark?.from === from ? selectedMark : null
  const lastFocused = focusedMark?.from === from ? focusedMark : null

  // The levels an overlap may shift right: at most 3, or a quarter of the column width.
  useLayoutEffect(() => {
    const body = bodyRef.current
    if (body === null) return undefined
    const measure = () => {
      const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 14
      const column = (body.clientWidth / scale - GRID.gutter) / 7
      setMaxLevel(Math.max(0, Math.min(GRID.maxLevels, Math.floor(column / 4 / GRID.indent))))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(body)
    return () => observer.disconnect()
  }, [])

  // The Tab stop is derived from what is on screen, so it never points at an item that is gone.
  const navColumns = useMemo<readonly NavColumn[]>(
    () =>
      dates.map((date) => ({
        date,
        items: (itemsByDate.get(date) ?? [])
          .filter((item) => startMinOf(item) !== null)
          .map((item) => ({ id: item.id, top: 0 })),
      })),
    [dates, itemsByDate],
  )
  const entry = entryPosition(navColumns, lastFocused, selected, today)

  const find = useCallback((date: DateKey, id: string | null): HTMLElement | null => {
    const scope = scrollRef.current
    if (scope === null) return null
    if (id === null) return scope.querySelector<HTMLElement>(`[data-column="${CSS.escape(date)}"]`)
    const column = scope.querySelector(`[data-column="${CSS.escape(date)}"]`)
    return column?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`) ?? null
  }, [])

  const anchorFor = useCallback(
    (date: DateKey, id: string): AnchorGetter =>
      (other) =>
        find(other?.date ?? date, other?.id ?? id) ?? find(date, null),
    [find],
  )

  /** The items of every day as they stand on screen, with their real tops, for the arrow keys. */
  const readColumns = useCallback((): readonly NavColumn[] => {
    const scope = scrollRef.current
    return dates.map((date) => {
      const column = scope?.querySelector(`[data-column="${CSS.escape(date)}"]`)
      const items = Array.from(column?.querySelectorAll<HTMLElement>('[data-item]') ?? []).map((element) => ({
        id: element.dataset.item ?? '',
        top: element.parentElement?.offsetTop ?? 0,
      }))
      return { date, items }
    })
  }, [dates])

  // After a week change: land on the edge item a cross asked for, or on the new entry item when focus was in the grid.
  useLayoutEffect(() => {
    const pending = intent.current
    intent.current = null
    if (pending === null && !hadFocus.current) return
    const columns = readColumns()
    if (pending !== null && pending !== 'entry') {
      const column = pending.edge === 'first' ? columns[0] : columns[columns.length - 1]
      const target = nearestInColumn(column, pending.top)
      find(
        target.kind === 'item' || target.kind === 'day' ? target.date : column.date,
        target.kind === 'item' ? target.id : null,
      )?.focus()
      return
    }
    if (entry !== undefined) find(entry.date, entry.id)?.focus()
    // Only a change of week moves focus, so the entry item is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from])

  const select = useCallback(
    (date: DateKey, id: string, button: HTMLButtonElement) => {
      setSelectedMark({ from, date, id })
      setFocusedMark({ from, date, id })
      button.focus()
      onOpenItem(date, id, anchorFor(date, id))
    },
    [anchorFor, from, onOpenItem],
  )

  const handleEmptyClick = useCallback(
    (date: DateKey, minute: number, point: CreateRequest['point']) => {
      setSelectedMark(null)
      onEmptyClick({ date, minute, point })
    },
    [onEmptyClick],
  )

  // A new item from the create menu: once it is in this week's items, select it (here, while rendering), then focus it,
  // scroll it clear of the header and open it (in the effect). A passive effect, not a layout one: by then a closing
  // modal menu has dropped its focus trap, so focus stays here.
  const revealReady = reveal !== undefined && (itemsByDate.get(reveal.date) ?? []).some((item) => item.id === reveal.id)
  const [selectedReveal, setSelectedReveal] = useState<RevealTarget | undefined>(undefined)
  if (revealReady && selectedReveal !== reveal) {
    setSelectedReveal(reveal)
    setSelectedMark({ from, date: reveal.date, id: reveal.id })
    setFocusedMark({ from, date: reveal.date, id: reveal.id })
  }
  const openedReveal = useRef<RevealTarget | null>(null)
  useEffect(() => {
    if (!revealReady || openedReveal.current === reveal) return
    openedReveal.current = reveal
    const button = find(reveal.date, reveal.id)
    button?.focus({ preventScroll: true })
    button?.scrollIntoView({ block: 'nearest' })
    if (reveal.open !== false) onOpenItem(reveal.date, reveal.id, anchorFor(reveal.date, reveal.id))
    onRevealed()
  }, [anchorFor, find, onOpenItem, onRevealed, reveal, revealReady])

  // A moved or resized item is selected and focused where it landed, once the grid has drawn it there.
  const landed = useRef<{ readonly date: DateKey; readonly id: string } | null>(null)
  useEffect(() => {
    const target = landed.current
    if (target === null) return
    const button = find(target.date, target.id)
    if (button === null) return
    landed.current = null
    button.focus({ preventScroll: true })
    button.scrollIntoView({ block: 'nearest' })
  })

  const handleDrag = useCallback(
    (outcome: Exclude<DragOutcome, { kind: 'click' }>) => {
      const landedRef = applyDrop(outcome, false)
      if (landedRef === undefined) return
      const { date, id } = landedRef
      landed.current = { date, id }
      setSelectedMark({ from, date, id })
      setFocusedMark({ from, date, id })
    },
    [from],
  )

  // A right click on an item selects and focuses it (no popup) before the context menu shows.
  const handleContextMenu = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const target = event.target instanceof Element ? event.target : null
      const item = target?.closest<HTMLElement>('[data-item]')
      const column = target?.closest<HTMLElement>('[data-column]')
      if (item === null || item === undefined || column === null || column === undefined) return
      const mark = { from, date: column.dataset.column ?? '', id: item.dataset.item ?? '' }
      setSelectedMark(mark)
      setFocusedMark(mark)
      item.focus({ preventScroll: true })
    },
    [from],
  )

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      hadFocus.current = true
      const item = event.target.closest<HTMLElement>('[data-item]')
      const column = event.target.closest<HTMLElement>('[data-column]')
      if (item !== null && column !== null) {
        setFocusedMark({
          from,
          date: column.dataset.column ?? '',
          id: item.dataset.item ?? '',
        })
      }
    },
    [from],
  )

  const handleBlur = useCallback((event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget
    if (next instanceof Node ? !event.currentTarget.contains(next) : event.target.isConnected) hadFocus.current = false
  }, [])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const target = event.target instanceof Element ? event.target : null
      const column = target?.closest<HTMLElement>('[data-column]')
      if (target === null || column === null || column === undefined) return
      if (event.key === 'Escape') {
        if (selected !== null && !overlayOpen) {
          event.preventDefault()
          setSelectedMark(null)
        }
        return
      }
      const itemElement = target.closest<HTMLElement>('[data-item]')
      const change = keyboardMove(event.key, { shift: event.shiftKey, mod: event.metaKey || event.ctrlKey, alt: event.altKey })
      if (change !== undefined) {
        event.preventDefault()
        if (itemElement === null || itemElement.dataset.start === undefined) return
        const ref = { date: column.dataset.column ?? '', id: itemElement.dataset.item ?? '' }
        const start = Number(itemElement.dataset.start)
        if (change.kind === 'resize') {
          const length = itemElement.dataset.length === '' ? 0 : Number(itemElement.dataset.length)
          handleDrag({ kind: 'resize', ref, endMin: start + length + change.minutes })
          return
        }
        const date = addDaysToKey(ref.date, change.days)
        // Nothing at the edge of the shown week: a drag never changes the week.
        if (dates.includes(date)) handleDrag({ kind: 'move', ref, target: { date, startMin: start + change.minutes } })
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !isNavKey(event.key)) return
      event.preventDefault()
      const current: NavPosition = {
        date: column.dataset.column ?? '',
        id: itemElement?.dataset.item ?? null,
      }
      const result = nextFocus(current, event.key, readColumns(), event.repeat)
      switch (result.kind) {
        case 'item':
          find(result.date, result.id)?.focus()
          return
        case 'day':
          find(result.date, null)?.focus()
          return
        case 'cross':
          intent.current = {
            edge: result.direction === -1 ? 'last' : 'first',
            top: result.top,
          }
          step(result.direction)
          return
        case 'none':
          return
        default: {
          const unreachable: never = result
          return unreachable
        }
      }
    },
    [dates, find, handleDrag, overlayOpen, readColumns, selected],
  )

  const liveDate = live?.item.placement.date ?? null
  const weekHasToday = dates.includes(today)

  return (
    <section aria-label={`Week of ${label}`} className="absolute inset-0">
      <div
        ref={scrollRef}
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="h-full overflow-x-hidden overflow-y-auto scroll-pt-48"
      >
        <div
          className="sticky top-0 z-40 grid h-(--grid-header) border-b border-border bg-background"
          style={{ gridTemplateColumns: COLUMNS_TEMPLATE }}
        >
          <div />
          {dates.map((date) => (
            <div key={date} className="flex min-w-0 items-center justify-center border-l border-border">
              <span
                className={cn(
                  'rounded-8 px-8 py-4 text-13 leading-14 font-medium',
                  date === today ? 'bg-inverse text-inverse-foreground' : 'text-foreground-secondary',
                )}
              >
                {dayHeaderLabel(date)}
              </span>
            </div>
          ))}
        </div>
        <div ref={bodyRef} className="relative" style={{ paddingBlock: rem(GRID.pad) }}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0"
            style={{ top: rem(GRID.pad), height: rem(DAY_HEIGHT) }}
          >
            {Array.from({ length: 25 }, (_, hour) => (
              <div
                key={hour}
                className="absolute h-px bg-border"
                style={{
                  top: rem(hour * GRID.hour),
                  left: rem(GRID.gutter),
                  right: 0,
                }}
              />
            ))}
          </div>
          <NowLine dates={dates} today={today} />
          <DragLayer kind="week" bodyRef={bodyRef} scrollRef={scrollRef} onFinish={handleDrag} onStart={onDragStart} />
          <div className="relative grid" style={{ gridTemplateColumns: COLUMNS_TEMPLATE }}>
            <HourGutter weekHasToday={weekHasToday} />
            {dates.map((date) => {
              const common = {
                date,
                items: itemsByDate.get(date) ?? [],
                projects: projectMap,
                liveId: date === liveDate && live !== undefined ? live.item.id : null,
                stintCounts: countsByDate.get(date) ?? NO_COUNTS,
                selectedId: selected?.date === date ? selected.id : null,
                entryId: entry?.date === date ? (entry.id ?? COLUMN_ENTRY) : null,
                maxLevel,
                onSelect: select,
                onEmptyClick: handleEmptyClick,
              } as const
              return date === liveDate && live !== undefined ? (
                <LiveColumn key={date} {...common} live={live} />
              ) : (
                <DayColumn key={date} {...common} liveEndMin={0} liveFocusedMin={undefined} livePlannedMin={null} />
              )
            })}
          </div>
        </div>
      </div>
      {/* After the scroll area, so its ref is attached when this layout effect runs. */}
      <InitialScroll scrollRef={scrollRef} />
    </section>
  )
}
