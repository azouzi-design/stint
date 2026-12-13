import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useMinuteNow } from '@/app'
import { formatMinutes, minutesOfDay, type DateKey } from '@/lib/dates'
import { DAY_HEIGHT, GRID, minuteToY, rem } from '@/lib/time-grid'
import { HOUR_LABELS, nowLabelHides } from './labels'
import { initialScrollTop } from './scroll'

/** The hour labels down the gutter; the one near the now line hides while the bold time takes its place. */
export function HourGutter({ weekHasToday }: { readonly weekHasToday: boolean }) {
  const now = useMinuteNow()
  const nowMin = minutesOfDay(now)
  return (
    <div aria-hidden className="relative" style={{ height: rem(DAY_HEIGHT) }}>
      {HOUR_LABELS.map((label, hour) =>
        weekHasToday && nowLabelHides(hour, nowMin) ? null : (
          <span
            key={label}
            className="absolute right-8 -translate-y-1/2 text-12 leading-14 text-foreground-tertiary tabular-nums"
            style={{ top: rem(minuteToY(hour * 60)) }}
          >
            {label}
          </span>
        ),
      )}
      {weekHasToday && (
        <span
          className="absolute right-8 -translate-y-1/2 text-12 leading-14 font-semibold text-foreground tabular-nums"
          style={{ top: rem(minuteToY(nowMin)) }}
        >
          {formatMinutes(nowMin)}
        </span>
      )}
    </div>
  )
}

/** The now line over the week: a faint hairline across every day, dark with a tick over today's column. */
export function NowLine({ dates, today }: { readonly dates: readonly DateKey[]; readonly today: DateKey }) {
  const now = useMinuteNow()
  const index = dates.indexOf(today)
  if (index === -1) return null
  const top = rem(GRID.pad + minuteToY(minutesOfDay(now)))
  const gutter = rem(GRID.gutter)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-0" style={{ top }}>
      <div className="absolute h-px -translate-y-1/2 bg-border" style={{ left: gutter, right: 0 }} />
      <div
        className="absolute h-px -translate-y-1/2 bg-foreground"
        style={{
          left: `calc(${gutter} + (100% - ${gutter}) * ${index} / ${dates.length})`,
          width: `calc((100% - ${gutter}) / ${dates.length})`,
        }}
      />
      <div
        className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
        style={{
          left: `calc(${gutter} + (100% - ${gutter}) * ${index} / ${dates.length})`,
        }}
      />
    </div>
  )
}

/** Scrolls the hours once, when the week view first mounts, so the current time sits a third of the way down. */
export function InitialScroll({ scrollRef }: { readonly scrollRef: RefObject<HTMLElement | null> }) {
  const now = useMinuteNow()
  const done = useRef(false)
  useLayoutEffect(() => {
    const element = scrollRef.current
    if (done.current || element === null) return
    done.current = true
    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 14
    element.scrollTop =
      initialScrollTop(minutesOfDay(now), element.clientHeight / scale, element.scrollHeight / scale) * scale
  })
  return null
}
