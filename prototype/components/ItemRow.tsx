import { useRef } from 'react'
import { addDays, endOfDay, isSameMonth, isWithinInterval, parseISO } from 'date-fns'
import { useDroppable } from '@dnd-kit/core'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ContextMenu, Popover } from 'radix-ui'
import ClockIcon from 'pixelarticons/svg/clock.svg?react'
import ChevronRightIcon from 'pixelarticons/svg/chevron-right.svg?react'
import CheckIcon from 'pixelarticons/svg/check.svg?react'
import ClipboardIcon from 'pixelarticons/svg/clipboard.svg?react'
import CloseIcon from 'pixelarticons/svg/close.svg?react'
import CopyIcon from 'pixelarticons/svg/copy.svg?react'
import CutIcon from 'pixelarticons/svg/cut.svg?react'
import FolderIcon from 'pixelarticons/svg/folder.svg?react'
import StopIcon from 'pixelarticons/svg/cancel.svg?react'
import ExternalLinkIcon from 'pixelarticons/svg/external-link.svg?react'
import NotesIcon from 'pixelarticons/svg/notes.svg?react'
import LoaderIcon from 'pixelarticons/svg/loader.svg?react'
import RepeatIcon from 'pixelarticons/svg/repeat.svg?react'
import { cn } from '@/lib/utils'
import { firstSentence, hasDetails, pausedOn, processDoneBy, processGroupId, ROUTINE_LABEL, routineGroupId, sessionTasksKey } from '../lib/details'
import { containerDate } from '../lib/routines'
import { clock, dayKey, formatDuration, formatTime, formatTimeRange, isoMinutes, timeframeMinutes } from '../lib/dates'
import { useSettings } from '../lib/settings'
import { DELETED_PROJECT_COLOR, PROJECT_COLORS } from '../lib/projects'
import { menuClass, menuItem, popoverClass } from '../lib/menu'
import { useShallow } from 'zustand/react/shallow'
import { sessionClock } from '../lib/session'
import { justDragged, touchMenuGuard } from '../lib/touchMenu'
import { useNow } from '../lib/useNow'
import { canPasteInto, isRepeating, useStore } from '../store'
import type { Item, ProcessItem, Repeat, RoutineItem, TaskItem } from '../types'
import { Grip } from './Grip'
import { ItemDetails, ProcessDetails, RoutineDetails, detailsClass } from './ItemDetails'
import { ProjectButton } from './ProjectButton'
import { ProjectPicker } from './ProjectPicker'
import { RichText } from './RichText'
import { StintMenuItem } from './StintMenu'

export const ROW_H = 'h-24' // 24px — shared by filled, empty, and editing rows

const rowBase = cn(ROW_H, 'row group/row flex items-center gap-6 border-b border-border px-6 text-[0.857rem] leading-none')

// ─── Empty row ─────────────────────────────────────────────────────────

/** Like a spreadsheet cell: a click only selects (focuses) it. A second click or Enter opens it; typing
 *  (or pasting) starts writing straight away. Escape or clicking elsewhere deselects. */
export function EmptyRow({ container, slot, inDay }: { container: string; slot: number; inDay: boolean }) {
  const startEditing = useStore((s) => s.startEditing)
  const wasSelected = useRef(false)
  const draft = { container, id: null, afterId: null, slot }
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${container}|${slot}` })
  const open = () => startEditing({ ...draft, pick: inDay })
  return (
    <RowMenu container={container} slot={slot}>
      <div
        ref={setNodeRef}
        tabIndex={0}
        aria-label="Empty row"
        className={cn(
          rowBase,
          'cursor-default outline-none hover:bg-neutral-5 focus:shadow-[inset_0_0_0_1px_rgb(var(--primitive-neutral-40))]',
          isOver && 'bg-neutral-5',
        )}
        onPointerDown={(e) => (wasSelected.current = document.activeElement === e.currentTarget)}
        onClick={(e) => {
          if (wasSelected.current) open()
          else e.currentTarget.focus()
        }}
        onKeyDown={(e) => {
          if (e.metaKey || e.ctrlKey) return
          if (e.key === 'Escape') return e.currentTarget.blur()
          if (e.key === 'Enter') open()
          else if (e.key.length === 1 && e.key !== ' ') startEditing({ ...draft, seed: e.key })
          else return
          e.preventDefault()
        }}
        onPaste={(e) => {
          e.preventDefault()
          const text = e.clipboardData.getData('text/plain')
          const s = useStore.getState()
          // A row copied just before pastes as that row; anything else starts a new row with the text.
          if (s.clipboard && text === s.clipboard.text && s.paste(container, null, slot)) return
          if (text.trim()) startEditing({ ...draft, seed: text.replace(/\s*\n\s*/g, ' ').trim() })
        }}
      />
    </RowMenu>
  )
}

/** An empty row in a static preview (no menu, no click). */
export function StaticEmptyRow() {
  return <div className={rowBase} />
}

// ─── Item row (sortable, right-click menu, project picker) ─────────────

export function ItemRow({ item }: { item: Item }) {
  const startEditing = useStore((s) => s.startEditing)
  const pickerOpen = useStore((s) => s.projectPickerFor === item.id)
  const detailsOpen = useStore((s) => s.detailsFor === item.id)
  const openProjectPicker = useStore((s) => s.openProjectPicker)
  const openDetails = useStore((s) => s.openDetails)
  const setProject = useStore((s) => s.setProject)
  const { setNodeRef, attributes, listeners, transform, transition, isDragging, isOver, active } = useSortable({ id: item.id })
  // A task dragged onto a focus session goes into it (see Calendar → dropInto).
  const dropTarget = useTaskDraggedOver(isOver && item.type === 'session', active?.id)
  const details = hasDetails(item)
  const onClick = () => {
    if (justDragged()) return
    if (details) openDetails(item.id)
    else startEditing({ container: item.container, id: item.id, afterId: null })
  }

  // Nesting: the context-menu trigger must wrap a real element, so Popover.Root sits outside it.
  // One popover per row, showing either the project picker or the item's details.
  return (
    <Popover.Root
      open={pickerOpen || detailsOpen}
      onOpenChange={(open) => {
        if (open) return
        openProjectPicker(null)
        openDetails(null)
      }}
    >
      <RowMenu container={item.container} item={item}>
        <Popover.Anchor asChild>
          <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            {...attributes}
            {...listeners}
            role={undefined}
            tabIndex={-1}
            data-item-id={item.id}
            className={cn(
              rowBase,
              'group/sort relative bg-muted',
              // The content slides over to make room for the grip.
              'transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:pl-20 motion-reduce:transition-none pointer-coarse:pl-20',
              details ? 'cursor-pointer hover:bg-neutral-5' : 'cursor-text',
              detailsOpen && 'bg-neutral-5',
              dropTarget && dropIntoClass,
              isDragging && 'opacity-30',
            )}
            onClick={onClick}
          >
            {/* The row drags from anywhere; the grip says so (its clicks don't open the row). */}
            <Grip onClick={(e) => e.stopPropagation()} />
            <RowContent item={item} interactive />
          </div>
        </Popover.Anchor>
      </RowMenu>
      <Popover.Portal>
        {pickerOpen ? (
          <Popover.Content
            side="bottom"
            align="start"
            sideOffset={4}
            onEscapeKeyDown={(e) => e.preventDefault()} // the picker handles Escape itself (form → list → close)
            className={popoverClass}
          >
            <ProjectPicker
              value={item.projectId}
              onPick={(projectId) => {
                setProject(item.id, projectId)
                openProjectPicker(null)
              }}
              onCancel={() => openProjectPicker(null)}
            />
          </Popover.Content>
        ) : (
          // Details: beside the row, top edges aligned (flips to the left near the screen edge).
          <Popover.Content
            side="right"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            onOpenAutoFocus={(e) => item.type !== 'note' && e.preventDefault()} // only a note opens ready to type
            onCloseAutoFocus={(e) => e.preventDefault()}
            className={detailsClass}
          >
            <ItemDetails item={item} />
          </Popover.Content>
        )}
      </Popover.Portal>
    </Popover.Root>
  )
}

/** Static look of a row; also used for the drag overlay. */
export function RowView({ item, className, style, dragging }: { item: Item; className?: string; style?: React.CSSProperties; dragging?: boolean }) {
  return (
    <div className={cn(rowBase, 'relative bg-muted', dragging && 'pl-20', className)} style={style}>
      {dragging && <Grip className="cursor-grabbing opacity-100" />}
      <RowContent item={item} />
    </div>
  )
}

function RowContent({ item, interactive }: { item: Item; interactive?: boolean }) {
  return (
    <>
      <Content item={item} />
      {interactive ? (
        // Click the dot to set / change the project; rows without one show an empty dot on hover.
        <ProjectButton itemId={item.id} projectId={item.projectId} emptyClass="opacity-0 group-hover/row:opacity-100" />
      ) : (
        <ProjectDot projectId={item.projectId} />
      )}
    </>
  )
}

// ─── Group rows (a day's routines of one repeat, its processes) ────────

/** A row standing for a list (opened in its popup): icon, label, "done/total"; struck once all are done. */
function GroupRow({ id, label, done, total, icon: Icon, panel, droppable }: GroupProps & { id: string; panel: React.ReactNode; droppable?: boolean }) {
  const open = useStore((s) => s.detailsFor === id)
  const openDetails = useStore((s) => s.openDetails)
  // Routine and processes rows take tasks dropped onto them (see Calendar → dropInto).
  const { setNodeRef, isOver, active } = useDroppable({ id: `into:${id}`, disabled: !droppable })
  const target = useTaskDraggedOver(isOver, active?.id)
  return (
    <Popover.Root open={open} onOpenChange={(o) => !o && openDetails(null)}>
      <Popover.Anchor asChild>
        <div
          role="button"
          ref={setNodeRef}
          aria-label={total ? `${label}, ${done} of ${total} done` : `${label}, paused`}
          className={cn(rowBase, 'cursor-pointer bg-muted hover:bg-neutral-5', open && 'bg-neutral-5', target && dropIntoClass)}
          onClick={() => openDetails(id)}
        >
          <GroupContent label={label} done={done} total={total} icon={Icon} />
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="right"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={detailsClass}
        >
          {panel}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

interface GroupProps {
  label: string
  done: number
  total: number
  icon: React.FC<React.SVGProps<SVGSVGElement>>
}

function GroupContent({ label, done, total, icon: Icon }: GroupProps) {
  const finished = total > 0 && done === total
  return (
    <>
      <Icon className="size-12 shrink-0 text-icon" />
      <Text done={finished}>{label}</Text>
      <span className={cn('shrink-0 tabular-nums', finished ? 'text-foreground-tertiary' : 'text-foreground-secondary')}>
        {total ? `${done}/${total}` : 'paused'}
      </span>
    </>
  )
}

const routineProps = (repeat: Repeat, tasks: RoutineItem[]): GroupProps => ({
  label: ROUTINE_LABEL[repeat],
  done: tasks.filter((t) => t.done).length,
  total: tasks.length,
  icon: RepeatIcon,
})

/** "Daily routine 3/5": a day's routine copies of one repeat. */
export function RoutineGroupRow({ container, repeat, tasks }: { container: string; repeat: Repeat; tasks: RoutineItem[] }) {
  return (
    <GroupRow
      id={routineGroupId(container, repeat)}
      {...routineProps(repeat, tasks)}
      droppable
      panel={<RoutineDetails container={container} repeat={repeat} tasks={tasks} />}
    />
  )
}

/** Paused processes don't count. */
const processProps = (date: string, processes: ProcessItem[]): GroupProps => {
  const active = processes.filter((p) => !pausedOn(p, date))
  return { label: 'Processes', done: active.filter((p) => processDoneBy(p, date)).length, total: active.length, icon: LoaderIcon }
}

/** "Processes 1/3": the ongoing processes carried over to this day. */
export function ProcessGroupRow({ container, processes }: { container: string; processes: ProcessItem[] }) {
  return (
    <GroupRow
      id={processGroupId(container)}
      {...processProps(containerDate(container)!, processes)}
      droppable
      panel={<ProcessDetails container={container} processes={processes} />}
    />
  )
}

/** Static look of the group rows (previews). */
export function GroupView({ container, repeat, tasks, processes }: { container: string; repeat?: Repeat; tasks?: RoutineItem[]; processes?: ProcessItem[] }) {
  const props = repeat ? routineProps(repeat, tasks!) : processProps(containerDate(container)!, processes!)
  return (
    <div className={cn(rowBase, 'bg-muted')}>
      <GroupContent {...props} />
    </div>
  )
}

/** Highlight of a row a dragged task will be dropped into. */
const dropIntoClass = 'bg-neutral-10 outline outline-1 -outline-offset-1 outline-foreground'

function useTaskDraggedOver(isOver: boolean, activeId: string | number | undefined) {
  return useStore((s) => isOver && s.items.find((i) => i.id === activeId)?.type === 'task')
}

// ─── Right-click menu ──────────────────────────────────────────────────

function RowMenu({ container, item, slot, children }: { container: string; item?: Item; slot?: number; children: React.ReactNode }) {
  const clipboard = useStore((s) => s.clipboard)
  const rules = useStore((s) => s.rules)
  const s = useStore.getState
  const canPaste = canPasteInto(clipboard, container)

  return (
    <ContextMenu.Root>
      {/* Item rows: on touch, long-press is the drag; releasing without moving opens this menu (see touchMenu). */}
      <ContextMenu.Trigger asChild {...(item ? touchMenuGuard : {})}>
        {children}
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content
          className={menuClass}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          {item?.type === 'task' && (
            <>
              <StintMenuItem item={item} />
              <TurnInto item={item} />
              <ContextMenu.Separator className="my-4 h-px bg-border" />
            </>
          )}
          {item && (
            <>
              <ContextMenu.Item className={menuItem} onSelect={() => s().copyItem(item.id)}>
                <CopyIcon className="size-12 shrink-0 text-icon" aria-hidden />
                Copy <Kbd>⌘C</Kbd>
              </ContextMenu.Item>
              <ContextMenu.Item className={menuItem} onSelect={() => s().cutItem(item.id)}>
                <CutIcon className="size-12 shrink-0 text-icon" aria-hidden />
                Cut <Kbd>⌘X</Kbd>
              </ContextMenu.Item>
            </>
          )}
          <ContextMenu.Item className={menuItem} disabled={!canPaste} onSelect={() => s().paste(container, item?.id ?? null, slot)}>
            <ClipboardIcon className="size-12 shrink-0 text-icon" aria-hidden />
            Paste <Kbd>⌘V</Kbd>
          </ContextMenu.Item>
          {item && (
            <>
              <ContextMenu.Item className={menuItem} onSelect={() => s().removeItem(item.id)}>
                <CloseIcon className="size-12 shrink-0 text-icon" aria-hidden />
                Clear
              </ContextMenu.Item>
              <ContextMenu.Separator className="my-4 h-px bg-border" />
              <ContextMenu.Item
                className={menuItem}
                // Wait for the menu to close before opening the picker, so focus lands in it.
                onSelect={() => setTimeout(() => s().openProjectPicker(item.id), 0)}
              >
                <FolderIcon className="size-12 shrink-0 text-icon" aria-hidden />
                Project…
              </ContextMenu.Item>
              {isRepeating(rules, item) && (
                <ContextMenu.Item className={menuItem} onSelect={() => s().stopRoutine(item.id)}>
                  <StopIcon className="size-12 shrink-0 text-icon" aria-hidden />
                  Stop repeating
                </ContextMenu.Item>
              )}
            </>
          )}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}

/** A task into a routine or a process, like dragging it onto those rows of a day (see startDay). */
function TurnInto({ item }: { item: TaskItem }) {
  const s = useStore.getState
  return (
    <>
      <ContextMenu.Sub>
        <ContextMenu.SubTrigger className={cn(menuItem, 'data-[state=open]:bg-muted')}>
          <RepeatIcon className="size-12 shrink-0 text-icon" aria-hidden />
          Make a routine
          <ChevronRightIcon className="ml-auto size-12 shrink-0 text-icon" aria-hidden />
        </ContextMenu.SubTrigger>
        <ContextMenu.Portal>
          <ContextMenu.SubContent className={cn(popoverClass, 'min-w-[8rem]')} sideOffset={4} collisionPadding={8}>
            {REPEATS.map(([repeat, label]) => (
              <ContextMenu.Item key={repeat} className={menuItem} onSelect={() => s().taskToRoutine(item.id, startDay(item.container), repeat)}>
                <RepeatIcon className="size-12 shrink-0 text-icon" aria-hidden />
                {label}
              </ContextMenu.Item>
            ))}
          </ContextMenu.SubContent>
        </ContextMenu.Portal>
      </ContextMenu.Sub>
      <ContextMenu.Item className={menuItem} onSelect={() => s().taskToProcess(item.id, startDay(item.container))}>
        <LoaderIcon className="size-12 shrink-0 text-icon" aria-hidden />
        Make a process
      </ContextMenu.Item>
    </>
  )
}

/** The day it starts on: a day's task, that day; a backlog task, today if its week / month is the
 *  current one, else that week's / month's first day. */
function startDay(container: string): string {
  const [kind, date] = container.split(':')
  if (kind === 'day') return container
  const first = parseISO(kind === 'week' ? date : `${date}-01`)
  const current = kind === 'week' ? isWithinInterval(new Date(), { start: first, end: endOfDay(addDays(first, 6)) }) : isSameMonth(new Date(), first)
  return dayKey(current ? new Date() : first)
}

const REPEATS: [Repeat, string][] = [
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
]

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <span className="ml-auto text-[0.786rem] text-foreground-tertiary">{children}</span>
)

// ─── Row contents per type ─────────────────────────────────────────────

function Content({ item }: { item: Item }) {
  switch (item.type) {
    case 'task':
      return (
        <>
          <Checkbox item={item} />
          <Text done={item.done}>
            <RichText value={item.text} />
          </Text>
        </>
      )
    case 'goal':
      return (
        <>
          <Checkbox item={item} round />
          <Text done={item.done} className="font-medium text-foreground">
            <RichText value={item.text} />
          </Text>
        </>
      )
    case 'routine':
      return (
        <>
          <Checkbox item={item} />
          <Text done={item.done}>
            <RichText value={item.text} />
          </Text>
          <RepeatIcon className="size-12 shrink-0 text-icon" aria-label={`Repeats ${item.repeat}`} />
        </>
      )
    case 'note':
      return (
        <Text className="text-foreground-tertiary">
          <RichText value={firstSentence(item.text)} />
        </Text>
      )
    case 'event':
      return (
        <>
          <ClockIcon className="size-12 shrink-0 text-icon" aria-label="Event" />
          <StartAndLength start={item.start} end={item.end} minutes={timeframeMinutes(item.start, item.end)} />
          <Text>
            <RichText value={item.title} />
          </Text>
          <HasNotes notes={item.notes} />
          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              title={`Join: ${item.link}`}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="shrink-0 rounded-2 text-icon hover:text-foreground"
            >
              <ExternalLinkIcon className="size-12" />
            </a>
          )}
        </>
      )
    case 'session':
      return <SessionContent item={item} />
  }
}

/** Event rows show when it starts and how long, the way it's typed: "17:00 30m" / "5pm 1h" (per Settings →
 *  Time format). The full span ("17:00–17:30") is in the tooltip and the details popup. */
function StartAndLength({ start, end, minutes, className }: { start: string; end: string | null; minutes: number; className?: string }) {
  const f = useSettings((s) => s.timeFormat)
  return (
    <Time className={className}>
      <span title={formatTimeRange(start, end, f)}>{formatTime(start, f)}</span>
      <span className="text-foreground-tertiary"> {formatDuration(minutes)}</span>
    </Time>
  )
}

function SessionContent({ item }: { item: Extract<Item, { type: 'session' }> }) {
  const active = item.status === 'active'
  const session = useStore((s) => (active && s.activeSession?.itemId === item.id ? s.activeSession : null))
  const now = useNow(15_000, active)
  const focusedMin = session
    ? sessionClock(session, now).focusedMs / 60_000
    : (item.focusedMin ?? isoMinutes(item.startedAt, item.endedAt ?? new Date(now).toISOString()))
  const paused = !!session?.pausedAt
  const f = useSettings((s) => s.timeFormat)
  const start = clock(item.startedAt)
  const span = formatTimeRange(start, active ? null : clock(item.endedAt!), f) // full timeframe in the tooltip
  // Duration first, then the name, or the start time when unnamed (never both): "1h Pitch deck" / "1h 17:00".
  return (
    <>
      <span
        className={cn('size-6 shrink-0 bg-foreground', active && (paused ? 'bg-neutral-40' : 'animate-pulse bg-success'))}
        aria-label={active ? 'Stint, active' : 'Stint'}
      />
      <Time className="text-foreground-secondary">
        <span title={span}>{formatDuration(focusedMin)}</span>
      </Time>
      {item.title ? (
        <span className="min-w-0 flex-1 truncate" title={span}>
          {item.title}
        </span>
      ) : (
        <>
          <Time>
            <span title={span}>{formatTime(start, f)}</span>
          </Time>
          <span className="flex-1" />
        </>
      )}
      <SessionTasks item={item} />
      <HasNotes notes={item.notes} />
    </>
  )
}

/** "2/3" tasks: the session's own tasks, plus (tentative) tasks elsewhere checked off while it ran. The popup lists them. */
function SessionTasks({ item }: { item: Extract<Item, { type: 'session' }> }) {
  const container = sessionTasksKey(item.id)
  const own = useStore(useShallow((s) => s.items.filter((i) => i.type === 'task' && i.container === container)))
  const elsewhere = item.taskIds?.length ?? 0
  const total = own.length + elsewhere
  if (!total) return null
  const done = own.filter((t) => t.type === 'task' && t.done).length + elsewhere
  return (
    <span className="shrink-0 text-foreground-tertiary tabular-nums">
      {done}/{total} {total === 1 ? 'task' : 'tasks'}
    </span>
  )
}

/** Small mark on a row whose popup holds notes. */
function HasNotes({ notes }: { notes?: string }) {
  if (!notes?.trim()) return null
  return <NotesIcon className="size-12 shrink-0 text-icon" aria-label="Has notes" />
}

/** Visual checkbox (also used by the row editor as a type preview). */
export function CheckboxMark({ done, round }: { done: boolean; round?: boolean }) {
  return (
    <span
      className={cn(
        'flex size-12 shrink-0 items-center justify-center border',
        round ? 'rounded-full' : 'rounded-2',
        done ? 'border-neutral-40 bg-neutral-40 text-background' : 'border-neutral-40 bg-background',
      )}
    >
      {done && <CheckIcon className="size-8" />}
    </span>
  )
}

function Checkbox({ item, round }: { item: Item & { done: boolean }; round?: boolean }) {
  const toggleDone = useStore((s) => s.toggleDone)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={item.done}
      aria-label={item.done ? 'Mark as not done' : 'Mark as done'}
      onClick={(e) => {
        e.stopPropagation()
        toggleDone(item.id)
      }}
      onPointerDown={(e) => e.stopPropagation()} // don't start a drag from the checkbox
      className="shrink-0 rounded-2 hover:opacity-70"
    >
      <CheckboxMark done={item.done} round={round} />
    </button>
  )
}

function Text({ done, className, children }: { done?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'min-w-0 flex-1 truncate leading-[1.4] text-foreground-secondary',
        className,
        done && 'text-foreground-tertiary line-through decoration-neutral-40',
      )}
    >
      {children}
    </span>
  )
}

function Time({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn('shrink-0 tabular-nums text-foreground-tertiary', className)}>{children}</span>
}

export function ProjectDot({ projectId }: { projectId: string | null }) {
  const project = useStore((s) => s.projects.find((p) => p.id === projectId))
  if (!project) return null
  const color = project.deleted ? DELETED_PROJECT_COLOR : PROJECT_COLORS[project.color]
  const name = project.deleted ? `~deleted-${project.name}` : project.name
  return (
    <span title={name} aria-label={`Project: ${name}`} className="size-6 shrink-0 rounded-full" style={{ background: color }} />
  )
}
