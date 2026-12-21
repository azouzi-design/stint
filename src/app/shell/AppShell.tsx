import { LiveAnnouncer } from '@/ui/LiveAnnouncer'
import type { ReactNode } from 'react'
import { MAIN_ID } from './ids'

export type AppShellProps = {
  /** The view (features 10 and 11). */
  readonly calendar: ReactNode
  /** The side panel card, or nothing. */
  readonly sidePanel: ReactNode
  readonly bottomBar: ReactNode
  /** Overlays that sit above the page, like the Notes dialog. */
  readonly overlay?: ReactNode
}

/** The page frame: a white calendar card on the gray canvas, a side panel slot beside it and the bottom bar under it. */
export function AppShell({ calendar, sidePanel, bottomBar, overlay }: AppShellProps) {
  return (
    <div className="flex h-dvh flex-col gap-12 overflow-hidden bg-muted px-16 pt-16 pb-12 text-foreground">
      <div className="relative flex min-h-0 flex-1 gap-12">
        <main
          id={MAIN_ID}
          tabIndex={-1}
          aria-label="Calendar"
          className="relative min-w-0 flex-1 overflow-auto rounded-12 bg-background outline-hidden focus-visible:shadow-focus"
        >
          {calendar}
        </main>
        {sidePanel}
      </div>
      {bottomBar}
      {overlay}
      <LiveAnnouncer />
    </div>
  )
}
