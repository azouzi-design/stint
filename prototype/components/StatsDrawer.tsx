// The Stats panel (desktop): focus time in the month shown, from its Stints (see SidePanel).
//   1. Focus time: the month's total, and how many Stints.
//   2. Per day: one bar per day of the month.
//   3. By project: where the time went.
import { useMemo, useState } from 'react'
import { eachDayOfInterval, endOfMonth, format, isAfter, isSameDay, isSameMonth, startOfDay, startOfMonth } from 'date-fns'
import { cn } from '@/lib/utils'
import { isoMinutes } from '../lib/dates'
import { DELETED_PROJECT_COLOR, PROJECT_COLORS } from '../lib/projects'
import { sessionClock } from '../lib/session'
import { START_SHORTCUT } from '../lib/startOverlay'
import { useNow } from '../lib/useNow'
import { useStore } from '../store'
import type { SessionItem } from '../types'
import { SidePanel } from './SidePanel'

const NO_PROJECT_COLOR = 'oklch(0.85 0 0)'

/** 45 → "45m", 135 → "2h 15m", 120 → "2h", 0 → "0m" */
const hm = (min: number) => {
  const m = Math.round(min)
  if (m < 60) return `${m}m`
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`
}

export function StatsDrawer({ month }: { month: Date }) {
  return (
    <SidePanel panel="stats" label="Stats" hint="focus time this month">
      <MonthStats month={month} />
    </SidePanel>
  )
}

function MonthStats({ month }: { month: Date }) {
  const items = useStore((s) => s.items)
  const projects = useStore((s) => s.projects)
  const active = useStore((s) => s.activeSession)
  const now = useNow(active ? 60_000 : 600_000) // a running Stint counts as it goes; today moves on at midnight

  const stats = useMemo(() => {
    const prefix = `day:${format(month, 'yyyy-MM')}-`
    const stints = items.filter((i): i is SessionItem => i.type === 'session' && i.container.startsWith(prefix))
    const minutesOf = (s: SessionItem) =>
      active?.itemId === s.id
        ? sessionClock(active, now).focusedMs / 60_000
        : (s.focusedMin ?? isoMinutes(s.startedAt, s.endedAt ?? new Date(now).toISOString()))

    const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) })
    const perDay = new Map<string, number>()
    const perProject = new Map<string | null, number>()
    let total = 0
    for (const s of stints) {
      const min = minutesOf(s)
      const day = s.container.slice(4)
      total += min
      perDay.set(day, (perDay.get(day) ?? 0) + min)
      perProject.set(s.projectId, (perProject.get(s.projectId) ?? 0) + min)
    }

    const byProject = [...perProject]
      .map(([id, min]) => {
        const p = id ? projects.find((x) => x.id === id) : undefined
        return {
          id,
          name: p?.name ?? 'No project',
          color: !p ? NO_PROJECT_COLOR : p.deleted ? DELETED_PROJECT_COLOR : PROJECT_COLORS[p.color],
          min,
        }
      })
      .sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : b.min - a.min)) // "No project" last

    // Days so far (the whole month once it's over): the average counts the days off too.
    const today = startOfDay(now)
    const elapsed = days.filter((d) => !isAfter(d, today)).length
    return {
      total,
      count: stints.length,
      days: days.map((d) => ({ date: d, min: perDay.get(format(d, 'yyyy-MM-dd')) ?? 0 })),
      average: elapsed ? total / elapsed : 0,
      byProject,
    }
  }, [items, projects, active, now, month])

  if (!stats.count)
    return (
      <div className="px-12 py-24 text-[0.857rem] text-foreground-tertiary">
        {isSameMonth(month, now) ? (
          <>
            No Stints yet this month. Start one with <span className="text-foreground-secondary">{START_SHORTCUT}</span>.
          </>
        ) : (
          <>No Stints in {format(month, 'MMMM yyyy')}.</>
        )}
      </div>
    )

  return (
    <div className="flex flex-col gap-24 px-12 pt-16">
      {/* 1. Focus time */}
      <section>
        <Title>Focus in {format(month, 'MMMM')}</Title>
        <div className="mt-4 flex items-baseline gap-8">
          <span className="text-[1.714rem] leading-none font-medium text-foreground tabular-nums">{hm(stats.total)}</span>
          <span className="text-[0.857rem] text-foreground-tertiary tabular-nums">
            {stats.count} {stats.count === 1 ? 'Stint' : 'Stints'}
          </span>
        </div>
      </section>

      {/* 2. Per day */}
      <PerDay days={stats.days} average={stats.average} now={now} />

      {/* 3. By project */}
      <section>
        <Title>By project</Title>
        <ul className="mt-8 flex flex-col gap-12">
          {stats.byProject.map((p) => (
            <li key={p.id ?? 'none'}>
              <div className="flex items-baseline gap-8 text-[0.857rem]">
                <span className="min-w-0 flex-1 truncate text-foreground-secondary">{p.name}</span>
                <span className="text-foreground tabular-nums">{hm(p.min)}</span>
                <span className="w-[2.5rem] text-right text-[0.786rem] text-foreground-tertiary tabular-nums">
                  {Math.round((p.min / stats.total) * 100)}%
                </span>
              </div>
              <div className="mt-4 h-6 rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(1, (p.min / stats.total) * 100)}%`, background: p.color }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-group-title text-foreground-tertiary">{children}</h3>
)

/** One bar per day of the month, as tall as its focus time. Hovering a day reads it out. */
function PerDay({ days, average, now }: { days: { date: Date; min: number }[]; average: number; now: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...days.map((d) => d.min), 1)
  const todayAt = days.findIndex((d) => isSameDay(d.date, now))
  // Day numbers: weekly (1, 8, 15…) and today's, never two side by side.
  const labelled = (i: number) => i === todayAt || (i % 7 === 0 && (todayAt < 0 || Math.abs(i - todayAt) > 1))
  const h = hover === null ? null : days[hover]
  return (
    <section>
      <div className="flex items-baseline justify-between gap-8">
        <Title>Per day</Title>
        <span className="text-[0.786rem] text-foreground-tertiary tabular-nums">
          {h ? (
            <>
              {format(h.date, 'EEE, MMM d')} · <span className="text-foreground">{hm(h.min)}</span>
            </>
          ) : (
            <>Average {hm(average)} a day</>
          )}
        </span>
      </div>
      <div className="mt-8 flex h-[5rem] items-end border-b border-neutral-30" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => {
          const today = i === todayAt
          return (
            // The whole column is the hover target, not just the bar.
            <div key={i} className="flex h-full flex-1 items-end px-[1px]" onMouseEnter={() => setHover(i)}>
              {d.min > 0 && (
                <div
                  className={cn(
                    'w-full rounded-t-4 transition-colors',
                    hover === i ? 'bg-foreground' : today ? 'bg-foreground/80' : 'bg-foreground/45',
                  )}
                  style={{ height: `${Math.max(3, (d.min / max) * 100)}%` }}
                />
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-4 flex text-[0.714rem] text-foreground-tertiary tabular-nums">
        {days.map((d, i) => (
          <span key={i} className={cn('flex-1 text-center whitespace-nowrap', i === todayAt && 'font-medium text-foreground')}>
            {labelled(i) ? format(d.date, 'd') : ''}
          </span>
        ))}
      </div>
    </section>
  )
}
