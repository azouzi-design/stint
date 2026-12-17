import { useCallback, useEffect, useRef, useState } from 'react'
import { CreateMenu } from '@/features/create-menu'
import { DateRangePopover } from '@/features/date-range'
import { ItemContextMenu } from '@/features/item-menu'
import { ItemPopup } from '@/features/item-popup'
import { MonthGrid } from '@/features/month-view'
import { StintBar } from '@/features/stint-bar'
import { WeekGrid } from '@/features/week-grid'
import type { CreateRequest, RevealTarget } from '@/lib/create-request'
import { NowProvider } from './clock'
import { useNavigationCount, useView, useVisibleRange } from './view/hooks'
import { AppShell } from './shell/AppShell'
import { AccountMenuStub } from './shell/stubs/AccountMenuStub'
import { BottomBar } from './shell/BottomBar'
import { NotesOverlay } from './shell/NotesOverlay'
import { SidePanel } from './shell/SidePanel'
import { useAppShortcuts } from './shell/useAppShortcuts'
import { useItemPopup } from './useItemPopup'
import { startKeyListener } from './shortcuts/registry'

interface MenuState {
  readonly request: CreateRequest
  /** False while it closes: the request stays mounted until the exit animation ends. */
  readonly open: boolean
  /** The view it opened on; any other view (browser back or forward included) closes it. */
  readonly viewKey: string
}

/** Changes with the view, the range shown and every back or forward move: whatever was opened on another one closes. */
function useViewKey(): string {
  const { from, to } = useVisibleRange()
  const navigations = useNavigationCount()
  const view = useView()
  return `${view} ${from} ${to} ${navigations}`
}

/** The create menu's wiring: an empty grid click opens it, a pick hands the new item back to the grid as `reveal`. */
function useCreateMenu(viewKey: string) {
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
  const viewKey = useViewKey()
  const create = useCreateMenu(viewKey)
  // A pasted item is revealed like a created one: selected, focused and scrolled into view, with no popup.
  const [pasted, setPasted] = useState<RevealTarget | undefined>(undefined)
  const { onRevealed: clearCreated } = create
  const clearReveal = useCallback(() => {
    setPasted(undefined)
    clearCreated()
  }, [clearCreated])
  const popup = useItemPopup(viewKey)
  const { takeEmptyClick } = popup
  const { onEmptyClick } = create
  // A click away from an open popup only closes it: no create menu.
  const handleEmptyClick = useCallback(
    (request: CreateRequest) => {
      if (!takeEmptyClick()) onEmptyClick(request)
    },
    [onEmptyClick, takeEmptyClick],
  )
  const grid = {
    onOpenItem: popup.onOpenItem,
    onEmptyClick: handleEmptyClick,
    reveal: pasted ?? create.reveal,
    onRevealed: clearReveal,
  }
  const { onClose: closePopup } = popup
  const closeOnDrag = useCallback(() => closePopup('outside'), [closePopup])
  return (
    <NowProvider now={now}>
      <AppShell
        calendar={
          <ItemContextMenu onReveal={setPasted}>
            {view === 'week' ? <WeekGrid {...grid} onDragStart={closeOnDrag} /> : <MonthGrid {...grid} onDragStart={closeOnDrag} />}
          </ItemContextMenu>
        }
        sidePanel={<SidePanel />}
        overlay={<NotesOverlay />}
        bottomBar={
          <BottomBar
            dateRange={(control) => <DateRangePopover {...control} />}
            stintSlot={<StintBar />}
            account={(control) => <AccountMenuStub {...control} />}
          />
        }
      />
      {popup.target !== null && (
        <ItemPopup
          key={popup.popupKey}
          target={popup.target}
          open={popup.open}
          onClose={(reason) => popup.onClose(reason, popup.popupKey)}
          onRetarget={popup.onRetarget}
          onPressOutside={popup.onPressOutside}
          returnFocus={popup.returnFocus}
        />
      )}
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
