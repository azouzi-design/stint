// The popup a calendar item opens when clicked: its full details, editable in place.
// Opened from ItemRow (anchored to the row's top-right). One panel per item type.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useShallow } from 'zustand/react/shallow'
import CalendarIcon from 'pixelarticons/svg/calendar.svg?react'
import ClockIcon from 'pixelarticons/svg/clock.svg?react'
import ExternalLinkIcon from 'pixelarticons/svg/external-link.svg?react'
import LinkIcon from 'pixelarticons/svg/link.svg?react'
import CloseIcon from 'pixelarticons/svg/close.svg?react'
import PauseIcon from '@/assets/icons/custom-pause.svg?react'
import PlayIcon from 'pixelarticons/svg/play.svg?react'
import NotesIcon from 'pixelarticons/svg/notes.svg?react'
import LoaderIcon from 'pixelarticons/svg/loader.svg?react'
import RepeatIcon from 'pixelarticons/svg/repeat.svg?react'
import ZapIcon from 'pixelarticons/svg/zap.svg?react'
import { cn } from '@/lib/utils'
import { clock, formatDuration, formatTime, formatTimeRange, isoMinutes, weekName } from '../lib/dates'
import { isDone, pauseAfter, pausedOn, processDoneBy, sinkDone, today, ROUTINE_LABEL, sessionTasksKey } from '../lib/details'
import { parseClock, parseLength, parseProgress } from '../lib/parse'
import { SECTION_LABEL } from '../lib/lists'
import { normalizeUrl, plainText, safeHref } from '../lib/rich'
import { retime, sessionClock, type TimeEdit } from '../lib/session'
import { useSettings } from '../lib/settings'
import { useNow } from '../lib/useNow'
import { useStore } from '../store'
import type { EventItem, Item, ItemFields, NoteItem, ProcessItem, Repeat, RoutineItem, Section, SessionItem, TaskItem } from '../types'
import { CheckboxMark } from './ItemRow'
import { EventTimeFields } from './EventTime'
import { ProjectButton } from './ProjectButton'
import { SortableLine, SortableLines } from './SortableLines'
import { LineMenu } from './StintMenu'
import { LinkedText } from './LinkedText'

export const detailsClass =
  'z-40 max-h-(--radix-popover-content-available-height) w-[20rem] overflow-y-auto rounded-8 border border-border bg-popover text-[0.857rem] shadow-md'

export function ItemDetails({ item }: { item: Item }) {
  switch (item.type) {
    case 'note':
      return <NoteDetails item={item} />
    case 'event':
      return <EventDetails item={item} />
    case 'session':
      return <SessionDetails item={item} />
    default:
      return null
  }
}

/** Change some of an item's fields (updateItem takes them all). */
function patch<T extends Item>(item: T, changes: Partial<T>) {
  const fields: Partial<Item> = { ...item, ...changes }
  delete fields.id
  delete fields.container
  delete fields.order
  delete fields.projectId
  useStore.getState().updateItem(item.id, fields as ItemFields)
}

// ─── Shared parts ──────────────────────────────────────────────────────

type Icon = React.FC<React.SVGProps<SVGSVGElement>>

function Header({ icon: Icon, label, container, children }: { icon: Icon; label: string; container: string; children?: React.ReactNode }) {
  return (
    <div className="flex h-32 items-center gap-6 border-b border-border px-12 text-[0.786rem] text-foreground-tertiary">
      <Icon className="size-12 shrink-0 text-icon" />
      <span className="font-medium text-foreground-secondary">{label}</span>
      {children}
      <span className="ml-auto">{whereLabel(container)}</span>
    </div>
  )
}

/** 'day:2026-11-18' → 'Wed 18 Nov' · 'week:2026-11-16:notes' → 'This week · Notes' · 'month:2026-11:notes' → 'November · Notes' */
function whereLabel(container: string): string {
  const [kind, date, section] = container.split(':')
  const what = section ? ` · ${SECTION_LABEL[section as Section]}` : ''
  if (kind === 'day') return format(parseISO(date), 'EEE d MMM')
  if (kind === 'week') return `${weekName(parseISO(date))}${what}`
  return `${format(parseISO(`${date}-01`), 'MMMM')}${what}`
}

/** A labeled line in a details panel: icon + content. */
function Field({ icon: Icon, label, children }: { icon: Icon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-28 items-center gap-8 px-12">
      <Icon className="size-12 shrink-0 text-icon" aria-label={label} />
      {children}
    </div>
  )
}

/** Look of a wrapping LinkedText line. */
const lineClass = '-mx-4 min-h-24 rounded-4 px-4 py-[3px] leading-[18px] break-words text-foreground hover:bg-muted focus-within:bg-muted'
const firstLine = 'flex h-24 shrink-0 items-center'
const inputClass =
  'h-24 min-w-0 flex-1 rounded-4 bg-transparent px-4 -mx-4 text-foreground outline-none hover:bg-muted focus:bg-muted placeholder:text-muted-foreground'

const notesClass = 'overflow-y-auto px-12 py-8 leading-[1.5] break-words text-foreground'

/** Free-text notes at the bottom of a panel. */
function NotesField({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <div className="flex border-t border-border">
      <LinkedText multiline value={value} onSave={onChange} autoFocus={autoFocus} placeholder="Notes" label="Notes" className={cn(notesClass, 'max-h-[40vh] min-h-[4.5rem]')} />
    </div>
  )
}

/** A line of text that wraps instead of scrolling sideways: its field is as tall as the text. */
const wrapClass = 'block h-auto min-h-24 resize-none overflow-hidden py-[3px] leading-[18px] break-words'

function useAutoHeight(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return ref
}

const oneParagraph = (text: string) => text.replace(/\s*\n\s*/g, ' ')

/** A text input that saves on Enter / blur; Escape (and an invalid value) puts the saved value back. */
function CommitInput({
  value,
  onCommit,
  className,
  ...props
}: { value: string; onCommit: (v: string) => boolean | void } & Omit<React.ComponentProps<'input'>, 'value' | 'onChange'>) {
  const [draft, setDraft] = useState(value)
  // Saved value changed (here or on another device): show it.
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setDraft(value)
  }
  const commit = () => {
    if (draft === value) return
    if (onCommit(draft.trim()) === false) setDraft(value)
  }
  const field = {
    value: draft,
    onBlur: commit,
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        commit()
        e.currentTarget.blur()
      }
      if (e.key === 'Escape' && draft !== value) {
        e.stopPropagation() // first Escape undoes the edit, the next one closes the popup
        setDraft(value)
      }
    },
  }
  return <input {...props} {...field} onChange={(e) => setDraft(e.target.value)} className={cn(inputClass, className)} />
}

// ─── Note ──────────────────────────────────────────────────────────────

function NoteDetails({ item }: { item: NoteItem }) {
  // Closing an emptied note deletes it (same as clearing a row's text).
  useEffect(
    () => () => {
      const s = useStore.getState()
      const now = s.items.find((i) => i.id === item.id)
      if (now?.type === 'note' && !now.text.trim()) s.removeItem(item.id)
    },
    [item.id],
  )

  return (
    <>
      <Header icon={NotesIcon} label="Note" container={item.container} />
      <div className="flex">
        <LinkedText
          multiline
          autoFocus // open with the cursor at the end of the text
          value={item.text}
          onSave={(text) => patch(item, { text })}
          placeholder="Write anything…"
          label="Note"
          className={cn(notesClass, 'max-h-[60vh] min-h-[10rem]')}
        />
      </div>
    </>
  )
}

// ─── Event ─────────────────────────────────────────────────────────────

function EventDetails({ item }: { item: EventItem }) {
  const href = item.link ? safeHref(item.link) : null
  return (
    <>
      <Header icon={CalendarIcon} label="Event" container={item.container} />
      <div className="flex flex-col gap-2 py-8">
        <div className="flex items-center gap-8 px-12 pb-4">
          <LinkedText
            value={item.title}
            onSave={(title) => (title ? patch(item, { title }) : false)}
            label="Title"
            placeholder="Title"
            className={cn(lineClass, 'text-[1rem] font-medium')}
          />
        </div>
        <div className="px-12">
          <EventTimeFields start={item.start} end={item.end} onChange={(start, end) => patch(item, { start, end })} />
        </div>
        <Field icon={LinkIcon} label="Link">
          <CommitInput
            value={item.link ?? ''}
            onCommit={(link) => patch(item, { link: link ? normalizeUrl(link) : null })}
            placeholder="Add a link"
            aria-label="Link"
            className="truncate"
          />
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex h-24 shrink-0 items-center gap-4 rounded-4 bg-foreground px-8 text-[0.786rem] font-medium text-background hover:opacity-80"
            >
              Join <ExternalLinkIcon className="size-12" />
            </a>
          )}
        </Field>
        <ProjectField item={item} />
      </div>
      <NotesField value={item.notes ?? ''} onChange={(notes) => patch(item, { notes })} />
    </>
  )
}

/** The item's project: dot + name, click to change it (or "Add project"). */
function ProjectField({ item }: { item: Item }) {
  return (
    <div className="flex min-h-28 items-center px-12">
      <ProjectButton itemId={item.id} projectId={item.projectId} withName />
    </div>
  )
}

// ─── Stint (focus session) ─────────────────────────────────────────────

function SessionDetails({ item }: { item: SessionItem }) {
  const timeFormat = useSettings((s) => s.timeFormat)
  const active = item.status === 'active'
  const session = useStore((s) => (active && s.activeSession?.itemId === item.id ? s.activeSession : null))
  const now = useNow(1_000, active)
  const focusedMin = session
    ? sessionClock(session, now).focusedMs / 60_000
    : (item.focusedMin ?? isoMinutes(item.startedAt, item.endedAt ?? new Date(now).toISOString()))
  const state = !session ? null : session.timeUpAt ? "Time's up" : session.pausedAt ? 'Paused' : 'Running'

  /** Correct a finished Stint's times. false = not possible (the input puts the old value back). */
  function edit(change: TimeEdit | null) {
    if (!change || !item.endedAt) return false
    const next = retime({ startedAt: item.startedAt, endedAt: item.endedAt, focusedMin: Math.round(focusedMin) }, change)
    if (!next) return false
    patch(item, next)
  }
  const timeInput = (key: 'start' | 'end', iso: string) => (
    <CommitInput
      value={formatTime(clock(iso), timeFormat)}
      onCommit={(typed) => {
        const time = parseClock(typed)
        return edit(time ? (key === 'start' ? { start: time } : { end: time }) : null)
      }}
      aria-label={key === 'start' ? 'Start time' : 'End time'}
      className="w-[4.5rem] flex-none bg-muted text-center tabular-nums mx-0"
    />
  )

  return (
    <>
      <Header icon={ZapIcon} label="Stint" container={item.container}>
        {state && <span className={cn('rounded-4 px-4', state === 'Running' ? 'bg-success/15 text-success' : 'bg-muted')}>{state}</span>}
      </Header>
      <div className="flex flex-col gap-2 py-8">
        <div className="flex items-center gap-8 px-12">
          <CommitInput
            value={item.title ?? ''}
            onCommit={(title) => patch(item, { title: title || undefined })}
            aria-label="Name"
            placeholder="Name this Stint"
            maxLength={80}
            className="h-28 text-[1rem] font-medium"
          />
        </div>
        <div className="flex items-baseline gap-8 px-12 pb-4">
          {active ? (
            <span className="text-[1.286rem] font-medium tabular-nums text-foreground">{formatDuration(focusedMin)}</span>
          ) : (
            <CommitInput
              value={formatDuration(focusedMin)}
              onCommit={(typed) => {
                const minutes = parseLength(typed)
                return edit(minutes ? { focusedMin: minutes } : null)
              }}
              aria-label="Focused time"
              title="Change the time you worked, e.g. 45m or 1h30"
              className="h-28 w-[5.5rem] flex-none bg-muted text-[1.286rem] font-medium tabular-nums mx-0 px-6"
            />
          )}
          <span className="text-foreground-tertiary">
            focused{session?.plannedMin ? ` of ${formatDuration(session.plannedMin)}` : ''}
          </span>
        </div>
        <Field icon={ClockIcon} label="Time">
          {active ? (
            <span className="tabular-nums text-foreground-secondary">
              {formatTimeRange(clock(item.startedAt), null, timeFormat)} now
            </span>
          ) : (
            <span className="flex items-center gap-4 text-foreground-tertiary">
              {timeInput('start', item.startedAt)}–{timeInput('end', item.endedAt!)}
            </span>
          )}
        </Field>
        <ProjectField item={item} />
      </div>
      <SessionTasks item={item} />
      <NotesField value={item.notes ?? ''} onChange={(notes) => patch(item, { notes })} />
    </>
  )
}

function SessionTasks({ item }: { item: SessionItem }) {
  const container = sessionTasksKey(item.id)
  const tasks = useStore(
    useShallow((s) => s.items.filter((i): i is TaskItem => i.type === 'task' && i.container === container).sort((a, b) => a.order - b.order)),
  )
  const shown = sinkDone(tasks, isDone)
  // Tentative: tasks elsewhere in the calendar checked off while the session ran.
  const ids = item.taskIds ?? []
  const finishedElsewhere = useStore(useShallow((s) => s.items.filter((i): i is TaskItem => i.type === 'task' && ids.includes(i.id))))

  return (
    <div className="border-t border-border py-8">
      <p className="px-12 pb-4 text-[0.786rem] font-medium text-foreground-tertiary">Tasks</p>
      <SortableLines ids={shown.map((t) => t.id)} onReorder={useStore.getState().reorderList}>
        {shown.map((t) => {
          const remove = () => useStore.getState().removeItem(t.id)
          return (
            <SortableLine key={t.id} id={t.id}>
              <LineMenu item={t} onClear={remove} stint={false}>
                <TaskLine task={t} onRemove={remove} removeLabel="Remove" />
              </LineMenu>
            </SortableLine>
          )
        })}
      </SortableLines>
      <NewTask onAdd={(text) => useStore.getState().addItem(container, null, { type: 'task', text, done: false })} />
      {finishedElsewhere.length > 0 && (
        <>
          <p className="px-12 pt-8 pb-4 text-[0.786rem] text-foreground-tertiary">Finished during this Stint</p>
          {finishedElsewhere.map((t) => (
            <div key={t.id} className="flex min-h-24 items-start gap-8 px-12 py-[3px] leading-[18px] text-foreground-secondary">
              <span className="mt-[3px]">
                <CheckboxMark done />
              </span>
              <span className="min-w-0 break-words">{plainText(t.text)}</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

/** A task inside a popup: checkbox + editable text. Clearing the text (or ×) removes it. */
function TaskLine({ task, onRemove, removeLabel }: { task: TaskItem | RoutineItem; onRemove: () => void; removeLabel: string }) {
  const s = useStore.getState
  return (
    <div className="group/line flex min-h-24 items-start gap-8 pr-12 pl-20">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? 'Mark as not done' : 'Mark as done'}
        onClick={() => s().toggleDone(task.id)}
        className="mt-6 shrink-0 rounded-2 hover:opacity-70"
      >
        <CheckboxMark done={task.done} />
      </button>
      <LinkedText
        value={task.text}
        onSave={(text) => (text ? patch<TaskItem | RoutineItem>(task, { text }) : onRemove())}
        label="Task"
        className={cn(lineClass, task.done && 'text-foreground-tertiary line-through decoration-neutral-40')}
      />
      <span className={firstLine}>
        <ProjectButton itemId={task.id} projectId={task.projectId} emptyClass="opacity-0 group-hover/line:opacity-100" />
      </span>
      <button
        type="button"
        onClick={onRemove}
        title={removeLabel}
        aria-label={removeLabel}
        className="mt-4 flex size-16 shrink-0 items-center justify-center rounded-4 text-icon opacity-0 group-hover/line:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
      >
        <CloseIcon className="size-12" />
      </button>
    </div>
  )
}

/** "Add a task" line: Enter adds it and stays ready for the next one. Leaving it (or closing the popup) adds it too. */
function NewTask({ onAdd, placeholder = 'Add a task' }: { onAdd: (text: string) => void; placeholder?: string }) {
  const [text, setText] = useState('')
  const area = useAutoHeight(text)
  // Read by the unmount below: a click outside can remove the popup without a blur.
  const latest = useRef({ text, onAdd })
  useLayoutEffect(() => {
    latest.current = { text, onAdd }
  })
  const add = () => {
    const typed = latest.current.text.trim()
    if (!typed) return
    latest.current.text = '' // a blur and the unmount must not both add it
    latest.current.onAdd(typed)
    setText('')
  }
  useEffect(() => () => add(), [])
  return (
    <div className="flex min-h-24 items-start gap-8 pr-12 pl-20">
      <span className="mt-6 flex size-12 shrink-0 items-center justify-center text-icon">+</span>
      <textarea
        ref={area}
        rows={1}
        value={text}
        onChange={(e) => setText(oneParagraph(e.target.value))}
        onBlur={() => document.hasFocus() && add()} // switching apps/tabs keeps what's being typed
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault() // never a line break
          add()
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(inputClass, wrapClass)}
      />
    </div>
  )
}

// ─── Routine (a day's daily / weekly / monthly routine, as one group) ───

export function RoutineDetails({ container, repeat, tasks }: { container: string; repeat: Repeat; tasks: RoutineItem[] }) {
  const done = tasks.filter((t) => t.done).length
  const shown = sinkDone(tasks, isDone)
  const s = useStore.getState
  return (
    <>
      <Header icon={RepeatIcon} label={ROUTINE_LABEL[repeat]} container={container}>
        <span className="tabular-nums">
          {done}/{tasks.length}
        </span>
      </Header>
      <div className="py-8">
        <SortableLines ids={shown.map((t) => t.id)} onReorder={s().reorderList}>
          {shown.map((t) => {
            // Leaving the routine: this day and the following ones (earlier days keep their history).
            const remove = () => {
              s().stopRoutine(t.id)
              s().removeItem(t.id)
            }
            return (
              <SortableLine key={t.id} id={t.id}>
                <LineMenu item={t} onClear={remove}>
                  <TaskLine task={t} onRemove={remove} removeLabel="Remove from the routine, from this day on" />
                </LineMenu>
              </SortableLine>
            )
          })}
        </SortableLines>
        <NewTask
          onAdd={(text) => {
            // A new task of this routine, repeating from this day (same weekday / day of the month).
            const id = s().addItem(container, tasks.at(-1)?.id ?? null, { type: 'routine', text, done: false, repeat })
            s().makeRoutine(id, repeat)
          }}
        />
      </div>
    </>
  )
}

// ─── Processes (carried over from day to day until 100%) ───────────────

export function ProcessDetails({ container, processes }: { container: string; processes: ProcessItem[] }) {
  const date = container.slice(4)
  const active = sinkDone(
    processes.filter((p) => !pausedOn(p, date)),
    (p) => processDoneBy(p, date),
  )
  const paused = processes.filter((p) => pausedOn(p, date))
  const done = active.filter((p) => processDoneBy(p, date)).length
  const { reorderList, moveProcess, openDetails, removeItem, items } = useStore.getState()
  const out = {
    label: (id: string) => {
      const p = items.find((i) => i.id === id)
      return p?.type === 'process' ? `${plainText(p.text)} · ${p.progress}%` : ''
    },
    onDrop: (id: string, day: string) => {
      moveProcess(id, day)
      openDetails(null)
    },
  }
  return (
    <>
      <Header icon={LoaderIcon} label="Processes" container={container}>
        <span className="tabular-nums">
          {done}/{active.length}
        </span>
      </Header>
      <div className="flex flex-col gap-4 py-8">
        <SortableLines ids={active.map((p) => p.id)} onReorder={reorderList} out={out}>
          {active.map((p) => (
            <SortableLine key={p.id} id={p.id}>
              <LineMenu item={p} onClear={() => removeItem(p.id)}>
                <ProcessLine process={p} date={date} />
              </LineMenu>
            </SortableLine>
          ))}
        </SortableLines>
        <NewTask
          placeholder="Add a process, e.g. Move flat 10%"
          onAdd={(typed) => {
            const { text, progress } = parseProgress(typed)
            useStore.getState().addItem(container, null, { type: 'process', text, progress, doneOn: progress === 100 ? date : null })
          }}
        />
      </div>
      {paused.length > 0 && (
        <div className="border-t border-border py-8">
          <p className="px-12 pb-4 text-[0.786rem] font-medium text-foreground-tertiary">Paused</p>
          <SortableLines ids={paused.map((p) => p.id)} onReorder={reorderList} out={out}>
            {paused.map((p) => (
              <SortableLine key={p.id} id={p.id}>
                <LineMenu item={p} onClear={() => removeItem(p.id)}>
                  <PausedLine process={p} date={date} />
                </LineMenu>
              </SortableLine>
            ))}
          </SortableLines>
        </div>
      )}
    </>
  )
}

const shortDay = (date: string) => format(parseISO(date), 'd MMM')
const iconButton = 'flex size-16 shrink-0 items-center justify-center rounded-4 text-icon hover:bg-muted hover:text-foreground'

function PausedLine({ process: p, date }: { process: ProcessItem; date: string }) {
  const resumes = pauseAfter(p, date)?.to
  return (
    <div className="flex min-h-24 items-center gap-8 py-[3px] pr-12 pl-20 text-foreground-tertiary">
      <span className="min-w-0 flex-1 break-words">{plainText(p.text)}</span>
      {resumes && <span className="shrink-0 text-[0.786rem]">back {shortDay(resumes)}</span>}
      <span className="shrink-0 text-[0.786rem] tabular-nums">{p.progress}%</span>
      <button type="button" onClick={() => useStore.getState().setPaused(p.id, false)} title="Resume from today" aria-label="Resume process" className={iconButton}>
        <PlayIcon className="size-12" />
      </button>
    </div>
  )
}

function ProcessLine({ process: p, date }: { process: ProcessItem; date: string }) {
  const remove = () => useStore.getState().removeItem(p.id)
  // Moved to a later day, seen from a day before it's set aside.
  const next = p.doneOn ? undefined : pauseAfter(p, date)
  const back = next && next.from > today() ? next.to : null
  const setProgress = (progress: number) =>
    // Reaching 100% finishes it on the day it's set from: it stays there (at 100%) and stops
    // carrying over to the next days. Going back below 100% reopens it.
    patch(p, { progress, doneOn: progress === 100 ? date : null })
  return (
    <div className="group/line pr-12 pl-20">
      <div className="flex min-h-24 items-start gap-8">
        <LinkedText
          value={p.text}
          onSave={(text) => (text ? patch(p, { text }) : remove())}
          label="Process"
          className={cn(lineClass, p.progress === 100 && 'text-foreground-tertiary line-through decoration-neutral-40')}
        />
        <span className={firstLine}>
          <ProjectButton itemId={p.id} projectId={p.projectId} emptyClass="opacity-0 group-hover/line:opacity-100" />
        </span>
        {!p.doneOn && (
          <button
            type="button"
            onClick={() => useStore.getState().setPaused(p.id, true)}
            title="Pause from today"
            aria-label="Pause process"
            className={cn(iconButton, 'mt-4 opacity-0 group-hover/line:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100')}
          >
            <PauseIcon className="size-12" />
          </button>
        )}
        <button
          type="button"
          onClick={remove}
          title="Delete process (from every day)"
          aria-label="Delete process"
          className="mt-4 flex size-16 shrink-0 items-center justify-center rounded-4 text-icon opacity-0 group-hover/line:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
        >
          <CloseIcon className="size-12" />
        </button>
      </div>
      <div className="flex h-20 items-center gap-8">
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={p.progress}
          onChange={(e) => setProgress(Number(e.target.value))}
          aria-label={`Progress of ${plainText(p.text)}`}
          className="h-4 min-w-0 flex-1 cursor-pointer accent-foreground"
        />
        <span className="w-32 shrink-0 text-right text-[0.786rem] tabular-nums text-foreground-secondary">{p.progress}%</span>
      </div>
      {back && <p className="pb-4 text-[0.786rem] text-foreground-tertiary">Moved to {shortDay(back)}</p>}
    </div>
  )
}
