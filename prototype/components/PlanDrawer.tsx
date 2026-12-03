// The Plan panel (desktop): the month's goals, notes and backlog, then each week's (see SidePanel).
import { useState } from 'react'
import { format } from 'date-fns'
import ChevronRightIcon from 'pixelarticons/svg/chevron-right.svg?react'
import { cn } from '@/lib/utils'
import { weekName } from '../lib/dates'
import { SECTION_LABEL, SECTIONS, type SectionCells } from '../lib/lists'
import { useStore } from '../store'
import { SectionBlock } from './Cells'
import { SidePanel } from './SidePanel'

export function PlanDrawer({
  month,
  monthCells,
  weeks,
}: {
  month: Date
  monthCells: SectionCells
  weeks: { start: Date; cells: SectionCells }[]
}) {
  // A row of the drawer being written in keeps a peek open, wherever the pointer goes.
  const writing = useStore((s) => !!s.editing && /^(week|month):/.test(s.editing.container))
  return (
    <SidePanel panel="plan" label="Plan" hint="month and weekly goals, notes, backlog" keepOpen={writing}>
      <PlanSection title={format(month, 'MMMM')} cells={monthCells} strong />
      {weeks.map((w) => (
        <PlanSection key={w.start.toISOString()} title={weekName(w.start)} cells={w.cells} />
      ))}
    </SidePanel>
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
