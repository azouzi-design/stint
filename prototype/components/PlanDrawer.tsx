// The Plan drawer (desktop): the month's goals, notes and backlog, then each week's, in a side panel.
// Hover the tab on the right edge to peek (it floats over the calendar); the Plan button, P or a click
// on the tab keeps it open (the calendar makes room).
import { useRef, useState } from 'react'
import { format } from 'date-fns'
import ChevronLeftIcon from 'pixelarticons/svg/chevron-left.svg?react'
import ChevronRightIcon from 'pixelarticons/svg/chevron-right.svg?react'
import PinIcon from 'pixelarticons/svg/map-pin.svg?react'
import { cn } from '@/lib/utils'
import { weekName } from '../lib/dates'
import { SECTION_LABEL, SECTIONS, type SectionCells } from '../lib/lists'
import { usePlan, usePlanKey } from '../lib/plan'
import { SectionBlock } from './Cells'

const PLAN_W = 'w-[22rem]' // the month grid leaves as much room (PLAN_ROOM) while it is kept open

const kbd = 'rounded-4 border border-current/30 px-4 text-[0.714rem] leading-[1.1rem] opacity-60'

/** Navbar button. */
export function PlanButton() {
  const pinned = usePlan((s) => s.pinned)
  const toggle = usePlan((s) => s.toggle)
  usePlanKey()
  return (
    <button
      type="button"
      onClick={toggle}
      title="Month and weekly goals, notes, backlog (P)"
      className={cn(
        'flex h-28 items-center gap-6 rounded-6 px-8 text-[0.857rem] font-medium',
        pinned ? 'bg-foreground text-background' : 'text-foreground-secondary hover:bg-muted',
      )}
    >
      Plan <span className={kbd}>P</span>
    </button>
  )
}

export function PlanDrawer({
  month,
  monthCells,
  weeks,
}: {
  month: Date
  monthCells: SectionCells
  weeks: { start: Date; cells: SectionCells }[]
}) {
  const pinned = usePlan((s) => s.pinned)
  const toggle = usePlan((s) => s.toggle)
  const { hovering, handlers, dismiss } = useHover()
  const open = pinned || hovering
  return (
    <>
      {/* Side tab, centered on the right edge */}
      <button
        type="button"
        {...handlers}
        onClick={toggle}
        title="Plan: month and weekly goals, notes, backlog (P)"
        className={cn(
          'fixed top-1/2 right-0 z-30 flex -translate-y-1/2 flex-col items-center gap-6 rounded-l-8 border border-r-0 border-neutral-30 bg-card px-4 py-12 text-foreground-secondary shadow-[-4px_0_12px_rgb(0_0_0/0.06)] transition-[transform,opacity] duration-200 hover:text-foreground',
          open && 'pointer-events-none translate-x-full opacity-0',
        )}
      >
        <ChevronLeftIcon className="size-12" />
        <span className="text-[0.786rem] font-medium [writing-mode:vertical-rl]">Plan</span>
      </button>

      <aside
        {...handlers}
        aria-label="Plan"
        className={cn(
          PLAN_W,
          'fixed top-48 right-0 bottom-0 z-30 overflow-y-auto border-l border-neutral-30 bg-card pb-96 transition-[transform,box-shadow] duration-200',
          open ? 'translate-x-0' : 'translate-x-full',
          open && !pinned && 'shadow-[-16px_0_32px_-12px_rgb(0_0_0/0.25)]',
        )}
      >
        <div className="sticky top-0 z-10 flex h-32 items-center justify-between border-b border-border bg-card px-12">
          <span className="text-group-title text-foreground">Plan</span>
          {pinned ? (
            <button
              type="button"
              title="Close (P)"
              onClick={() => {
                dismiss()
                toggle()
              }}
              className="flex size-24 items-center justify-center rounded-4 text-icon hover:bg-muted"
            >
              <ChevronRightIcon className="size-14" />
            </button>
          ) : (
            <button
              type="button"
              title="Keep open (P)"
              onClick={toggle}
              className="flex h-24 items-center gap-4 rounded-4 px-6 text-[0.786rem] text-foreground-tertiary hover:bg-muted hover:text-foreground"
            >
              <PinIcon className="size-12" /> Keep open
            </button>
          )}
        </div>
        <PlanSection title={format(month, 'MMMM')} cells={monthCells} strong />
        {weeks.map((w) => (
          <PlanSection key={w.start.toISOString()} title={weekName(w.start)} cells={w.cells} />
        ))}
      </aside>
    </>
  )
}

/** One folding section: the month (open), or a week (this week open). */
function PlanSection({ title, cells, strong }: { title: string; cells: SectionCells; strong?: boolean }) {
  const n = SECTIONS.reduce((a, s) => a + cells[s].items.length, 0)
  const [open, setOpen] = useState(strong || title === 'This week')
  return (
    <section className="border-b border-neutral-30">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-32 w-full items-center gap-6 px-12 text-left hover:bg-muted"
      >
        <ChevronRightIcon className={cn('size-12 text-icon transition-transform', open && 'rotate-90')} />
        <span className={cn('text-group-title', strong || open ? 'text-foreground' : 'text-foreground-secondary')}>
          {title}
        </span>
        <span className="ml-auto text-[0.786rem] text-foreground-tertiary tabular-nums">{n || ''}</span>
      </button>
      {open && (
        <div className="px-6 pb-8">
          {SECTIONS.map((s) => (
            <SectionBlock key={s} section={s} label={SECTION_LABEL[s]} cell={cells[s]} />
          ))}
        </div>
      )}
    </section>
  )
}

/** Hovering (opens after a beat, closes after a grace so the pointer can cross from the tab to the panel),
 *  or focus inside (typing in the panel keeps it open). */
function useHover() {
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const timer = useRef<number>(undefined)
  const later = (v: boolean, ms: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHover(v), ms)
  }
  return {
    hovering: hover || focus,
    dismiss: () => {
      window.clearTimeout(timer.current)
      setHover(false)
      setFocus(false)
    },
    handlers: {
      onMouseEnter: () => later(true, 120),
      onMouseLeave: () => later(false, 300),
      onFocus: () => setFocus(true),
      onBlur: (e: React.FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocus(false),
    },
  }
}
