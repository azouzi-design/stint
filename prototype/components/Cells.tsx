import { useContext } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { weekLabel, weekName, weekNumberLabel } from '../lib/dates'
import { isDone, pausedOn, processDoneBy, processesOn, routineGroups, sinkDone } from '../lib/details'
import { useShallow } from 'zustand/react/shallow'
import type { ProcessItem } from '../types'
import type { EditMode } from '../lib/parse'
import { PreviewContext, SECTION_LABEL, SECTIONS, type SectionCells } from '../lib/lists'
import { useStore } from '../store'
import type { Item, Section } from '../types'
import { EmptyRow, GroupView, ItemRow, ProcessGroupRow, RoutineGroupRow, RowView, StaticEmptyRow } from './ItemRow'
import { RowEditor } from './RowEditor'
import { noShift } from './dnd'
import { insertAt, layout } from '../lib/slots'

/** Rows visible in a day before it scrolls (spreadsheet-like density). */
export const DAY_ROWS = 10
const CELL_HEADER = 'flex h-28 shrink-0 items-center gap-6 px-6 text-group-title'
// 28px header + 10 × 24px rows
const CELL_H = 'h-[19.43rem]' // 272px at 14px base

interface RowListProps {
  container: string
  items: Item[]
  /** Pad with empty rows up to this many (always at least 1 empty row). */
  min?: number
  /** Day cells: `/` picker + event shortcut. */
  inDay?: boolean
  /** Weekly/monthly sections: fixed type for new rows. */
  sectionMode?: EditMode
}

export function RowList(props: RowListProps) {
  return useContext(PreviewContext) ? <StaticRowList {...props} /> : <LiveRowList {...props} />
}

/** Days show their routines as one row per repeat, then their processes as one row, at the top;
 *  the other items as rows. (Processes are carried over from the day they started.) */
function useDayGroups(container: string, items: Item[], inDay: boolean) {
  const date = inDay ? container.slice(4) : null
  const processes = useStore(useShallow((s) => (date ? processesOn(s.items, date) : NO_PROCESSES)))
  if (!inDay) return { groups: [], processes, rest: items }
  return { groups: routineGroups(items), processes, rest: items.filter((i) => i.type !== 'routine' && i.type !== 'process') }
}
const NO_PROCESSES: ProcessItem[] = []

/** The processes row is finished once all its active processes are. */
function processesDone(date: string, processes: ProcessItem[]) {
  const active = processes.filter((p) => !pausedOn(p, date))
  return active.length > 0 && active.every((p) => processDoneBy(p, date))
}

function StaticRowList({ container, items: all, min = 0, inDay = false }: RowListProps) {
  const { groups, processes, rest: items } = useDayGroups(container, all, inDay)
  const groupRows = groups.length + (processes.length ? 1 : 0)
  const rows = [
    ...groups.map((g) => ({
      done: g.tasks.every((t) => t.done),
      node: <GroupView key={g.repeat} container={container} repeat={g.repeat} tasks={g.tasks} />,
    })),
    ...(processes.length
      ? [{ done: processesDone(container.slice(4), processes), node: <GroupView key="processes" container={container} processes={processes} /> }]
      : []),
  ]
  const shown = sinkWithinRows(layout(items))
  return (
    <div>
      {sinkDone(rows, (r) => r.done).map((r) => r.node)}
      {Array.from({ length: rowCount(shown, min - groupRows) }, (_, n) => {
        const item = shown.get(n)
        return item ? <RowView key={item.id} item={item} /> : <StaticEmptyRow key={`empty-${n}`} />
      })}
    </div>
  )
}

function LiveRowList({ container, items: all, min = 0, inDay = false, sectionMode }: RowListProps) {
  const { groups, processes, rest: items } = useDayGroups(container, all, inDay)
  const editing = useStore((s) => (s.editing?.container === container ? s.editing : null))
  const editorProps = { container, inDay, sectionMode }
  const draft = editing && editing.id === null ? editing : null

  const groupRows = useGroupRows(container, groups, processes)
  let rows = layout(items)
  // A new row opens where it was started, else below its anchor, else in the first free row.
  if (draft) {
    const after = [...rows].find(([, i]) => i.id === draft.afterId)?.[0]
    let at = draft.slot ?? (after === undefined ? 0 : after + 1)
    if (draft.slot === undefined && after === undefined) while (rows.has(at)) at++
    rows = insertAt<Item | 'draft'>(rows, at, 'draft') as Map<number, Item>
  }
  const shown = sinkWithinRows(rows)
  const count = rowCount(shown, min - groupRows.length)

  // The whole list is a drop target, and so is each row; items are sortable among themselves.
  const { setNodeRef, isOver } = useDroppable({ id: `drop:${container}` })
  const ids = Array.from({ length: count }, (_, n) => shown.get(n)).flatMap((i) => (i && (i as unknown) !== 'draft' ? [i.id] : []))
  return (
    <div ref={setNodeRef} className={cn(isOver && 'bg-neutral-5')}>
      {sinkDone(groupRows, (g) => g.done).map((g) => g.node)}
      <SortableContext items={ids} strategy={noShift}>
        {Array.from({ length: count }, (_, n) => {
          const item = shown.get(n) as Item | 'draft' | undefined
          if (!item) return <EmptyRow key={`empty-${n}`} container={container} slot={n} inDay={inDay} />
          if (item === 'draft')
            return (
              <RowEditor key={`draft-${n}`} afterId={draft!.afterId} slot={n} pick={draft!.pick} seed={draft!.seed} {...editorProps} />
            )
          return editing?.id === item.id ? (
            <RowEditor key={`edit-${item.id}`} item={item} afterId={null} {...editorProps} />
          ) : (
            <ItemRow key={item.id} item={item} />
          )
        })}
      </SortableContext>
    </div>
  )
}

/** A day's routine and processes rows, above the numbered rows. */
function useGroupRows(container: string, groups: ReturnType<typeof routineGroups>, processes: ProcessItem[]) {
  const rows = groups.map((g) => ({
    done: g.tasks.every((t) => t.done),
    node: <RoutineGroupRow key={`routines-${g.repeat}`} container={container} repeat={g.repeat} tasks={g.tasks} />,
  }))
  if (processes.length)
    rows.push({
      done: processesDone(container.slice(4), processes),
      node: <ProcessGroupRow key="processes" container={container} processes={processes} />,
    })
  return rows
}

/** Finished items move below the others, among the rows in use (display only). */
function sinkWithinRows(rows: Map<number, Item>): Map<number, Item> {
  const used = [...rows.keys()].sort((a, b) => a - b)
  const sunk = sinkDone(used.map((n) => rows.get(n)!), (i) => (i as unknown) !== 'draft' && isDone(i))
  return new Map(used.map((n, k) => [n, sunk[k]]))
}

/** Rows to draw: at least `min`, and always an empty one below the last used. */
const rowCount = (rows: Map<number, unknown>, min: number) => Math.max(min, Math.max(-1, ...rows.keys()) + 2, 1)

export function DayCell({
  container,
  date,
  inMonth,
  isToday,
  items,
}: {
  container: string
  date: Date
  inMonth: boolean
  isToday: boolean
  items: Item[]
}) {
  if (!inMonth) {
    return (
      <div className={cn(CELL_H, 'flex flex-col border-r border-border bg-muted/60')}>
        <div className={cn(CELL_HEADER, 'text-muted-foreground')}>{format(date, 'd')}</div>
      </div>
    )
  }
  return (
    <div data-day={container.slice(4)} className={cn(CELL_H, 'flex min-w-0 flex-col border-r border-border')}>
      <div className={cn(CELL_HEADER, isToday ? 'text-foreground' : 'text-foreground-tertiary')}>
        {format(date, 'd')}
        {isToday && <span className="size-4 rounded-full bg-foreground" aria-label="Today" />}
      </div>
      <div className="cell-scroll min-h-0 flex-1 overflow-y-auto border-t border-border">
        <RowList container={container} items={items} min={DAY_ROWS} inDay />
      </div>
    </div>
  )
}

const SECTION_MODE: Record<Section, EditMode> = { goals: 'goal', notes: 'note', backlog: 'task' }

export function SectionBlock({ section, label, cell, min }: { section: Section; label: string; cell: SectionCells[Section]; min?: number }) {
  return (
    <section>
      <h3 className="flex h-24 items-end px-6 pb-4 text-[0.786rem] font-medium text-foreground-tertiary">{label}</h3>
      <div className="border-t border-border">
        <RowList container={cell.container} items={cell.items} min={min} sectionMode={SECTION_MODE[section]} />
      </div>
    </section>
  )
}

export function WeekCell({ start, cells }: { start: Date; cells: SectionCells }) {
  return (
    <div className={cn(CELL_H, 'flex min-w-0 flex-col bg-card')}>
      <div className={cn(CELL_HEADER, 'text-foreground-tertiary')} title={`${weekLabel(start)} · ${weekNumberLabel(start)}`}>
        {weekName(start)}
      </div>
      <div className="cell-scroll min-h-0 flex-1 overflow-y-auto border-t border-border">
        {SECTIONS.map((s) => (
          <SectionBlock key={s} section={s} label={SECTION_LABEL[s]} cell={cells[s]} />
        ))}
      </div>
    </div>
  )
}

export function MonthRow({ month, cells }: { month: Date; cells: SectionCells }) {
  const name = format(month, 'MMMM')
  return (
    <div className="grid grid-cols-3 border-b border-neutral-30 bg-card">
      {SECTIONS.map((s) => (
        <div key={s} className="cell-scroll h-[13.71rem] min-w-0 overflow-y-auto border-r border-border last:border-r-0">
          <SectionBlock section={s} label={`${name} ${SECTION_LABEL[s].toLowerCase()}`} cell={cells[s]} min={6} />
        </div>
      ))}
    </div>
  )
}
