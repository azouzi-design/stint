// A side panel on the right (desktop): Plan or Stats. Hover its tab on the right edge to peek (it floats
// over the calendar); its navbar button, its key or a click on the tab keeps it open (the calendar makes
// room). One panel at a time: keeping one open closes the other.
import { useEffect, useRef, useState } from 'react'
import ChevronLeftIcon from 'pixelarticons/svg/chevron-left.svg?react'
import ChevronRightIcon from 'pixelarticons/svg/chevron-right.svg?react'
import PinIcon from 'pixelarticons/svg/map-pin.svg?react'
import { cn } from '@/lib/utils'
import { usePlan, usePanelKeys, type Panel } from '../lib/plan'

const PANEL_W = 'w-[22rem]' // the month grid leaves as much room (PLAN_ROOM) while one is kept open

const kbd = 'rounded-4 border border-current/30 px-4 text-[0.714rem] leading-[1.1rem] opacity-60'

const KEY: Record<Panel, string> = { plan: 'P', stats: 'S' }
/** Side tabs stack around the middle of the right edge: Plan just above it, Stats just below. */
const TAB_AT: Record<Panel, string> = { plan: 'bottom-[calc(50%+3px)]', stats: 'top-[calc(50%+3px)]' }

/** Navbar button. */
export function PanelButton({ panel, label, hint }: { panel: Panel; label: string; hint: string }) {
  const pinned = usePlan((s) => s.pinned === panel)
  const toggle = usePlan((s) => s.toggle)
  return (
    <button
      type="button"
      onClick={() => toggle(panel)}
      title={`${hint} (${KEY[panel]})`}
      className={cn(
        'flex h-28 items-center gap-6 rounded-6 px-8 text-[0.857rem] font-medium',
        pinned ? 'bg-foreground text-background' : 'text-foreground-secondary hover:bg-muted',
      )}
    >
      {label} <span className={kbd}>{KEY[panel]}</span>
    </button>
  )
}

/** The navbar's panel buttons, and the P / S keys. */
export function PanelButtons() {
  usePanelKeys()
  return (
    <>
      <PanelButton panel="stats" label="Stats" hint="Focus time this month" />
      <PanelButton panel="plan" label="Plan" hint="Month and weekly goals, notes, backlog" />
    </>
  )
}

export function SidePanel({
  panel,
  label,
  hint,
  keepOpen = false,
  children,
}: {
  panel: Panel
  label: string
  hint: string
  /** Keeps a peek open wherever the pointer goes (e.g. one of its rows is being written in). */
  keepOpen?: boolean
  children: React.ReactNode
}) {
  const pinnedPanel = usePlan((s) => s.pinned)
  const pinned = pinnedPanel === panel
  const toggle = usePlan((s) => s.toggle)
  const tab = useRef<HTMLButtonElement>(null)
  const aside = useRef<HTMLElement>(null)
  const hovering = useHover(tab, aside)
  // Peeks only while no panel is kept open (that one shows instead).
  const open = pinned || (!pinnedPanel && (hovering || keepOpen))
  const peeking = open && !pinned
  const otherPeeking = usePlan((s) => !!s.peek && s.peek !== panel)
  useEffect(() => {
    if (peeking) usePlan.setState({ peek: panel })
    else if (usePlan.getState().peek === panel) usePlan.setState({ peek: null })
  }, [peeking, panel])
  return (
    <>
      {/* Side tab on the right edge (hidden while any panel is open) */}
      <button
        ref={tab}
        type="button"
        onClick={() => toggle(panel)}
        title={`${label}: ${hint} (${KEY[panel]})`}
        className={cn(
          TAB_AT[panel],
          'fixed right-0 z-30 flex flex-col items-center gap-6 rounded-l-8 border border-r-0 border-neutral-30 bg-card px-4 py-12 text-foreground-secondary shadow-[-4px_0_12px_rgb(0_0_0/0.06)] transition-[translate,opacity] duration-200 hover:text-foreground',
          (open || pinnedPanel || otherPeeking) && 'pointer-events-none translate-x-full opacity-0',
        )}
      >
        <ChevronLeftIcon className="size-12" />
        <span className="text-[0.786rem] font-medium [writing-mode:vertical-rl]">{label}</span>
      </button>

      <aside
        ref={aside}
        data-side-panel={panel}
        data-open={open || undefined}
        aria-label={label}
        className={cn(
          PANEL_W,
          'fixed top-48 right-0 bottom-0 overflow-y-auto border-l border-neutral-30 bg-card pb-96 transition-[translate,box-shadow] duration-200',
          // Open = no translate at all: any translate (even 0) makes the panel the frame for the row
          // editor's fixed positioning, which then lands far off to the right.
          open ? 'z-30' : 'z-20 translate-x-full',
          open && !pinned && 'shadow-[-16px_0_32px_-12px_rgb(0_0_0/0.25)]',
        )}
      >
        <div className="sticky top-0 z-10 flex h-32 items-center justify-between border-b border-border bg-card px-12">
          <span className="text-group-title text-foreground">{label}</span>
          {pinned ? (
            <button
              type="button"
              title={`Close (${KEY[panel]})`}
              onClick={() => toggle(panel)}
              className="flex size-24 items-center justify-center rounded-4 text-icon hover:bg-muted"
            >
              <ChevronRightIcon className="size-14" />
            </button>
          ) : (
            <button
              type="button"
              title={`Keep open (${KEY[panel]})`}
              onClick={() => toggle(panel)}
              className="flex h-24 items-center gap-4 rounded-4 px-6 text-[0.786rem] text-foreground-tertiary hover:bg-muted hover:text-foreground"
            >
              <PinIcon className="size-12" /> Keep open
            </button>
          )}
        </div>
        {children}
      </aside>
    </>
  )
}

/** The pointer over the tab or the panel (by position: menus opened from the panel block pointer events
 *  on the page), or a menu / popup open: opens after a beat, closes after a grace (so the pointer can cross
 *  from the tab to the panel, or pass by). */
function useHover(tab: React.RefObject<HTMLElement | null>, panel: React.RefObject<HTMLElement | null>) {
  const [hover, setHover] = useState(false)
  const want = useRef(false)
  const closed = useRef(false)
  const timer = useRef<number>(undefined)
  useEffect(() => {
    const over = (el: HTMLElement | null, x: number, y: number) => {
      const r = el?.getBoundingClientRect()
      return !!r && x >= r.left && x < r.right && y >= r.top && y < r.bottom
    }
    const move = (e: PointerEvent) => {
      const inside =
        over(tab.current, e.clientX, e.clientY) ||
        over(panel.current, e.clientX, e.clientY) ||
        // a menu / popup opened from the panel keeps it open (but never opens it)
        (want.current && !!document.querySelector('[data-radix-popper-content-wrapper]'))
      if (closed.current) {
        if (inside) return // just closed or switched with the pointer on it: no peek until the pointer leaves
        closed.current = false
      }
      if (inside === want.current) return
      want.current = inside
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setHover(inside), inside ? 120 : 300)
    }
    // The kept-open panel changed (closed with the arrow, the button, P / S, or switched to the other one):
    // no stale peek is left under the pointer.
    const unsubscribe = usePlan.subscribe((s, prev) => {
      if (s.pinned === prev.pinned) return
      window.clearTimeout(timer.current)
      want.current = false
      closed.current = true
      setHover(false)
    })
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      unsubscribe()
      window.removeEventListener('pointermove', move)
      window.clearTimeout(timer.current)
    }
  }, [tab, panel])
  return hover
}
