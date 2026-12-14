import { PopupShell } from '@/ui/PopupShell'
import { Button } from '@/ui/Button'
import { Calendar1Icon, CrossLargeIcon } from '@/ui/icons'
import { useScope, useShortcut, useShortcutLabel } from '../../shortcuts/hooks'
import { goToToday, setView, useRangeLabel } from '../../view/hooks'
import type { OverlayControl } from '../BottomBar'

/** The date range button and its popover. Feature 12 puts the mini calendar and the Weekly, Monthly and Today buttons inside. */
export function DateRangeStub({ open, onOpenChange }: OverlayControl) {
  const label = useRangeLabel()
  const key = useShortcutLabel('shell.dateRange')
  useScope('date-range', open)
  useShortcut('shell.dateRange', () => onOpenChange(true))
  // Radix returns focus to the button when the popover closes.
  useShortcut('dateRange.close', () => onOpenChange(false))
  useShortcut('dateRange.week', () => setView('week'))
  useShortcut('dateRange.month', () => setView('month'))
  useShortcut('dateRange.today', goToToday)

  return (
    <PopupShell
      open={open}
      onOpenChange={onOpenChange}
      side="top"
      align="start"
      width="sm"
      icon={<Calendar1Icon />}
      closeIcon={<CrossLargeIcon />}
      title="Date range"
      trigger={
        <Button size="lg" className="shrink-0 whitespace-nowrap" shortcut={key.shown}>
          {label}
        </Button>
      }
    >
      <p className="px-10 pb-10 text-13 text-foreground-tertiary">Coming soon</p>
    </PopupShell>
  )
}
