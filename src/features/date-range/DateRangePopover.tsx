import { useState } from 'react'
import { useToday } from '@/data'
import type { DateKey } from '@/lib/dates'
import { Button } from '@/ui/Button'
import { PopupShell } from '@/ui/PopupShell'
import { SegmentedControl } from '@/ui/SegmentedControl'
import {
  goToToday,
  setDate,
  setView,
  useDate,
  useRangeLabel,
  useScope,
  useShortcut,
  useShortcutLabel,
  useView,
  useVisibleRange,
  type ViewName,
} from '@/app'
import { MiniCalendar } from './MiniCalendar'

export type DateRangePopoverProps = {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

/** The date range button and its panel: a mini calendar to jump to any day, Weekly / Monthly, and Today (spec 0008). */
export function DateRangePopover({ open, onOpenChange }: DateRangePopoverProps) {
  const label = useRangeLabel()
  const view = useView()
  const date = useDate()
  const range = useVisibleRange()
  const today = useToday()
  const key = useShortcutLabel('shell.dateRange')
  const week = useShortcutLabel('dateRange.week')
  const month = useShortcutLabel('dateRange.month')
  const todayKey = useShortcutLabel('dateRange.today')
  useScope('date-range', open)
  useShortcut('shell.dateRange', () => onOpenChange(true))
  // Radix returns focus to the button when the popover closes.
  useShortcut('dateRange.close', () => onOpenChange(false))
  useShortcut('dateRange.week', () => setView('week'))
  useShortcut('dateRange.month', () => setView('month'))
  // Today also counts its presses, so the calendar returns to today's month even when the view is already there.
  const [todayJumps, setTodayJumps] = useState(0)
  const jumpToToday = () => {
    goToToday()
    setTodayJumps((jumps) => jumps + 1)
  }
  useShortcut('dateRange.today', jumpToToday)

  const pick = (day: DateKey) => {
    setDate(day)
    onOpenChange(false)
  }

  return (
    <PopupShell
      open={open}
      onOpenChange={onOpenChange}
      side="top"
      align="start"
      width="calendar"
      header="hidden"
      title="Date range"
      initialFocus='[data-day][tabindex="0"]'
      trigger={
        <Button size="lg" className="shrink-0 whitespace-nowrap" shortcut={key.shown}>
          {label}
        </Button>
      }
    >
      <MiniCalendar date={date} range={range} today={today} todayJumps={todayJumps} onPick={pick} />
      <div className="flex items-center justify-between gap-8">
        <SegmentedControl<ViewName>
          aria-label="View"
          className="w-192 shrink-0"
          value={view}
          onValueChange={setView}
          items={[
            { value: 'week', label: 'Weekly', shortcut: week.shown },
            { value: 'month', label: 'Monthly', shortcut: month.shown },
          ]}
        />
        <Button shortcut={todayKey.shown} onClick={jumpToToday}>
          Today
        </Button>
      </div>
    </PopupShell>
  )
}
