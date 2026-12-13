import { lazy, Suspense, useId, useLayoutEffect, useRef } from 'react'
import { IconButton } from '@/ui/IconButton'
import { CrossLargeIcon } from '@/ui/icons'
import { closePanel, usePanel } from '../view/hooks'
import type { PanelName } from '../view/types'
import { panelButtonId } from './ids'
import { PanelBoundary } from './PanelBoundary'

// Only the bodies load on demand. The frame, the close button and the bar button stay eager (spec 0005).
const PlanBody = lazy(() => import('./stubs/PlanBodyStub'))
const StatsBody = lazy(() => import('./stubs/StatsBodyStub'))

type SidePanelName = Exclude<PanelName, 'notes'>

const TITLES: Readonly<Record<SidePanelName, string>> = { plan: 'Plan', stats: 'Stats' }

function Body({ panel }: { readonly panel: SidePanelName }) {
  switch (panel) {
    case 'plan':
      return <PlanBody />
    case 'stats':
      return <StatsBody />
    default: {
      const unreachable: never = panel
      return unreachable
    }
  }
}

function SidePanelCard({ panel }: { readonly panel: SidePanelName }) {
  const titleId = useId()
  const asideRef = useRef<HTMLElement>(null)
  const panelRef = useRef(panel)
  useLayoutEffect(() => {
    panelRef.current = panel
  })

  // Runs when the card leaves the page, before its elements are removed: if focus was inside, hand it to the bar button.
  useLayoutEffect(
    () => () => {
      if (asideRef.current?.contains(document.activeElement) !== true) return
      const button = document.getElementById(panelButtonId(panelRef.current))
      queueMicrotask(() => button?.focus())
    },
    [],
  )

  return (
    <aside
      ref={asideRef}
      aria-labelledby={titleId}
      className="absolute inset-y-0 right-0 z-10 flex w-panel flex-col overflow-hidden rounded-12 bg-background shadow-overlay lg:static lg:z-auto lg:shrink-0 lg:shadow-none"
    >
      <div className="flex h-52 shrink-0 items-center justify-between gap-8 pr-8 pl-16">
        <h2 id={titleId} className="truncate text-14 font-semibold">
          {TITLES[panel]}
        </h2>
        <IconButton variant="ghost" aria-label={`Close ${TITLES[panel]}`} icon={<CrossLargeIcon />} onClick={closePanel} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PanelBoundary key={panel} onClose={closePanel}>
          <Suspense fallback={null}>
            <Body panel={panel} />
          </Suspense>
        </PanelBoundary>
      </div>
    </aside>
  )
}

/** The side card on the right of the calendar for Plan and Stats. Opening it never moves focus. */
export function SidePanel() {
  const panel = usePanel()
  if (panel === null || panel === 'notes') return null
  return <SidePanelCard panel={panel} />
}
