import { useCallback, useEffect, useRef, useState } from 'react'
import { CreateMenu } from '@/features/create-menu'
import { DateRangePopover } from '@/features/date-range'
import { MonthGrid } from '@/features/month-view'
import { WeekGrid } from '@/features/week-grid'
import type { CreateRequest, RevealTarget } from '@/lib/create-request'
import { NowProvider } from './clock'
import { useNavigationCount, useView, useVisibleRange } from './view/hooks'
import { AppShell } from './shell/AppShell'
import { AccountMenuStub } from './shell/stubs/AccountMenuStub'
import { BottomBar } from './shell/BottomBar'
import { NotesOverlay } from './shell/NotesOverlay'
import { SidePanel } from './shell/SidePanel'
import { StintBarStub } from './shell/stubs/StintBarStub'
import { useAppShortcuts } from './shell/useAppShortcuts'
import { startKeyListener } from './shortcuts/registry'

interface MenuState {
  readonly request: CreateRequest
  /** False while it closes: the request stays mounted until the exit animation ends. */
  readonly open: boolean
  /** The view it opened on; any other view (browser back or forward included) closes it. */
  readonly viewKey: string
}

/** The create menu's wiring: an empty grid click opens it, a pick hands the new item back to the grid as `reveal`. */
function useCreateMenu() {
  const { from, to } = useVisibleRange()
  const navigations = useNavigationCount()
  const view = useView()
  const viewKey = `${view} ${from} ${to} ${navigations}`
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [reveal, setReveal] = useState<RevealTarget | undefined>(undefined)
  // True from open until the menu has left the page, so a click while it is open or closing opens nothing.
  const busy = useRef(false)
  const returnFocus = useRef<Element | null>(null)

  // The click's view is read here, not from a closure, so the callback stays stable and the memoized days never redraw.
  const latestViewKey = useRef(viewKey)
  useEffect(() => {
    latestViewKey.current = viewKey
  })

  const onEmptyClick = useCallback((request: CreateRequest) => {
    if (busy.current) return
    busy.current = true
    returnFocus.current = document.activeElement
    setMenu({ request, open: true, viewKey: latestViewKey.current })
  }, [])

  const onClose = useCallback(() => setMenu((current) => (current === null || !current.open ? current : { ...current, open: false })), [])

  const onClosed = useCallback((picked: boolean) => {
    busy.current = false
    setMenu(null)
    const back = returnFocus.current
    returnFocus.current = null
    if (!picked && back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true })
  }, [])

  const onRevealed = useCallback(() => setReveal(undefined), [])

  return {
    onEmptyClick,
    onClose,
    onClosed,
    request: menu?.request ?? null,
    open: menu !== null && menu.open && menu.viewKey === viewKey,
    reveal,
    onCreated: setReveal,
    onRevealed,
  }
}

export type AppProps = {
  /** A fixed clock for stories; the real one ticks when left out. */
  readonly now?: Date
}

/** The composition root: starts the one key listener, fills every shell slot and attaches the app wide shortcuts. */
export default function App({ now }: AppProps = {}) {
  useEffect(() => startKeyListener(), [])
  useAppShortcuts()
  const view = useView()
  const create = useCreateMenu()
  const grid = { onEmptyClick: create.onEmptyClick, reveal: create.reveal, onRevealed: create.onRevealed }
  return (
    <NowProvider now={now}>
      <AppShell
        calendar={view === 'week' ? <WeekGrid {...grid} /> : <MonthGrid {...grid} />}
        sidePanel={<SidePanel />}
        overlay={<NotesOverlay />}
        bottomBar={
          <BottomBar
            dateRange={(control) => <DateRangePopover {...control} />}
            stintSlot={<StintBarStub />}
            account={(control) => <AccountMenuStub {...control} />}
          />
        }
      />
      <CreateMenu
        request={create.request}
        open={create.open}
        onCreated={create.onCreated}
        onClose={create.onClose}
        onClosed={create.onClosed}
      />
    </NowProvider>
  )
}
