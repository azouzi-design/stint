import type { KeyboardEvent } from 'react'
import { startMinOf, type Item, type Project } from '@/data'
import type { LiveState } from '@/lib/calendar-item'
import { formatMinutes, type DateKey } from '@/lib/dates'
import { ItemRow } from './ItemRow'

export type DayPopoverProps = {
  readonly date: DateKey
  /** The day's items in day order. */
  readonly items: readonly Item[]
  readonly projects: ReadonlyMap<string, Project>
  readonly selectedId: string | null
  readonly liveId: string | null
  readonly liveStatus: LiveState
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
}

/** The content of the day popover: every item of the day with its start time, or a plain message for an empty day. */
export function DayPopover({ date, items, projects, selectedId, liveId, liveStatus, onSelect }: DayPopoverProps) {
  if (items.length === 0) {
    return <p className="px-10 py-8 text-13 text-foreground-tertiary">Nothing on this day</p>
  }

  // ↑ and ↓ move between rows; every other key, ← and → included, is left alone.
  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-item]'))
    const index = rows.findIndex((row) => row === document.activeElement)
    if (index === -1) return
    event.preventDefault()
    const next = Math.min(rows.length - 1, Math.max(0, index + (event.key === 'ArrowDown' ? 1 : -1)))
    rows[next].focus()
  }

  return (
    <ul
      onKeyDown={handleKeyDown}
      className="m-0 flex max-h-[min(calc(480rem/14),70vh)] list-none flex-col gap-2 overflow-y-auto p-0"
    >
      {items.map((item, index) => {
        const start = startMinOf(item)
        return (
          <li key={item.id} className="flex h-20 shrink-0 items-center gap-8" {...(index === 0 ? { 'data-popover-first': '' } : {})}>
            <span className="w-40 shrink-0 pl-4 text-12 text-foreground-tertiary tabular-nums">
              {start === null ? '' : formatMinutes(start)}
            </span>
            <div className="h-20 min-w-0 flex-1">
              <ItemRow
                item={item}
                date={date}
                projects={projects}
                selected={selectedId === item.id}
                liveId={liveId}
                liveStatus={liveStatus}
                tabIndex={index === 0 ? 0 : -1}
                onSelect={onSelect}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
