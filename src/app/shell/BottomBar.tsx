import { useState, type ReactNode } from 'react'
import { Button } from '@/ui/Button'
import { useShortcutLabel } from '../shortcuts/hooks'
import { togglePanel, useNavigationCount, usePanel } from '../view/hooks'
import { panelButtonId } from './ids'

/** What an overlay in the bar needs: whether it is open, and a way to open or close it. */
export type OverlayControl = {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export type BottomBarProps = {
  readonly dateRange: (control: OverlayControl) => ReactNode
  readonly stintSlot: ReactNode
  readonly account: (control: OverlayControl) => ReactNode
}

type BarOverlay = 'date-range' | 'account-menu'

/**
 * The bottom bar. Left and right zones are equal width, so the Stint bar slot sits on the window's center and
 * shrinks (440 down to 240) before it can touch a control. One overlay (date range or account menu) is open at a time.
 */
export function BottomBar({ dateRange, stintSlot, account }: BottomBarProps) {
  const panel = usePanel()
  const navigations = useNavigationCount()
  const stats = useShortcutLabel('shell.stats')
  const plan = useShortcutLabel('shell.plan')
  // Open state is tied to the history position, so back and forward close the overlay without an effect.
  const [opened, setOpened] = useState<{ readonly navigation: number; readonly which: BarOverlay | null }>({
    navigation: navigations,
    which: null,
  })
  const current = opened.navigation === navigations ? opened.which : null

  const controlFor = (which: BarOverlay): OverlayControl => ({
    open: current === which,
    onOpenChange: (open) =>
      setOpened((previous) => {
        const now = previous.navigation === navigations ? previous.which : null
        if (open) return { navigation: navigations, which }
        return { navigation: navigations, which: now === which ? null : now }
      }),
  })

  return (
    <nav aria-label="Calendar controls" className="flex h-40 shrink-0 items-center gap-12">
      <div className="flex flex-1 basis-0 items-center justify-start">{dateRange(controlFor('date-range'))}</div>
      <div className="w-stint-bar-fit shrink-0">{stintSlot}</div>
      <div className="flex flex-1 basis-0 items-center justify-end gap-8">
        <Button
          id={panelButtonId('stats')}
          size="lg"
          className="shrink-0 aria-pressed:bg-border"
          pressed={panel === 'stats'}
          shortcut={stats.shown}
          onClick={() => togglePanel('stats')}
        >
          Stats
        </Button>
        <Button
          id={panelButtonId('plan')}
          size="lg"
          className="shrink-0 aria-pressed:bg-border"
          pressed={panel === 'plan'}
          shortcut={plan.shown}
          onClick={() => togglePanel('plan')}
        >
          Plan
        </Button>
        {account(controlFor('account-menu'))}
      </div>
    </nav>
  )
}
