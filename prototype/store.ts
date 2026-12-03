import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { addDays, addMonths, addWeeks, format, isSameMonth, parseISO, startOfMonth } from 'date-fns'
import { dayKey, monthForWeek, monthWeeks, weekStartOf, weekInMonth } from './lib/dates'
import { plainText } from './lib/rich'
import { useSettings } from './lib/settings'
import { idbStorage } from './lib/storage'
import { containerDate, routineCopyId, ruleDates } from './lib/routines'
import { MIN_SAVED_MS, sessionClock } from './lib/session'
import { dropAt, fromRows, insertAt, layout } from './lib/slots'
import { movedProcess, pausesFrom, today } from './lib/details'
import type { ActiveSession, Clipboard, Editing, Item, ItemFields, ProcessItem, Project, Repeat, RoutineRule, Section, SyncMeta } from './types'

interface State {
  items: Item[]
  projects: Project[]
  rules: RoutineRule[]

  /** First day of the month being viewed. Not persisted: always opens on today. */
  viewMonth: Date
  shiftMonth: (delta: number) => void
  /** First day of the week being viewed (mobile). Kept in sync with viewMonth, which always overlaps it:
   *  today's week ↔ today's month; any other week ↔ the month holding its middle day. */
  viewWeek: Date
  shiftWeek: (delta: number) => void
  goToToday: () => void

  /** Row currently being edited (not persisted). */
  editing: Editing | null
  startEditing: (e: Editing) => void
  stopEditing: () => void

  /** Add in row `slot`, else below `afterId`, else in the first free row. Rows in the way move down. Returns the new id. */
  addItem: (container: string, afterId: string | null, fields: ItemFields, projectId?: string | null, slot?: number) => string
  updateItem: (id: string, fields: ItemFields) => void
  removeItem: (id: string) => void
  toggleDone: (id: string) => void
  setProject: (id: string, projectId: string | null) => void
  /** Drag & drop: move to `container` at `index` (no type conversion). */
  moveItem: (id: string, container: string, index: number) => void
  /** Drag & drop in the calendar: move to row `slot` of `container`, starting from `before` (the items
   *  as they were when the drag began, so passing over rows doesn't push them for good). */
  placeItem: (id: string, container: string, slot: number, before: Item[]) => void
  /** Put items back where they were in `before` (a drag that didn't drop anywhere). */
  restorePlaces: (before: Item[]) => void
  /** After a drop: convert the item to fit its container (e.g. goal ↔ task). */
  adaptToContainer: (id: string) => void
  /** A popup's list dragged into a new order (`ids` as now shown): a Stint's tasks, a day's routine
   *  tasks (later days follow) or the processes. */
  reorderList: (ids: string[]) => void
  /** Move a process to a day (see movedProcess). */
  moveProcess: (id: string, date: string) => void
  /** Set a process aside from today, or take it back. */
  setPaused: (id: string, paused: boolean) => void

  clipboard: Clipboard | null
  copyItem: (id: string) => void
  cutItem: (id: string) => void
  /** Paste in row `slot`, else below `afterId`, else in the first free row. False if the item can't go there. */
  paste: (container: string, afterId: string | null, slot?: number) => boolean

  createProject: (name: string, color: string) => string
  updateProject: (id: string, patch: Partial<Pick<Project, 'name' | 'color'>>) => void
  deleteProject: (id: string) => void
  /** Item whose project picker is open from the right-click menu (not persisted). */
  projectPickerFor: string | null
  openProjectPicker: (id: string | null) => void
  /** Item whose details popup is open (not persisted). */
  detailsFor: string | null
  openDetails: (id: string | null) => void

  /** Turn a day item into the first copy of a repeating routine. */
  makeRoutine: (id: string, repeat: Repeat) => void
  /** Drop a task into a day's routine group: it becomes a routine task repeating from that day. */
  taskToRoutine: (id: string, container: string, repeat: Repeat) => void
  /** Drop a task onto a day's processes row: it becomes a process at 0%, starting that day. */
  taskToProcess: (id: string, container: string) => void
  /** Stop a routine after this copy: later copies are removed. */
  stopRoutine: (id: string) => void
  /** Generate missing routine copies for the visible month. */
  ensureRoutines: () => void

  /** The running focus session, if any. */
  activeSession: ActiveSession | null
  /** Creates an active session row in today's cell and starts the countdown (null = no timecap: counts up).
   *  `fromId`: the item it is made from. The Stint takes its project, and replaces it if it's a task. */
  startSession: (minutes: number | null, title?: string, fromId?: string) => void
  pauseSession: () => void
  resumeSession: () => void
  /** Called when the countdown reaches zero: the session then waits for the user. */
  markTimeUp: () => void
  /** Add minutes (also from the time-up state: the wait isn't counted as focus time). */
  extendSession: (minutes: number) => void
  /** Finish now (stopped early) or at the time-up point. Sessions under a minute are discarded. */
  finishSession: () => void

  /** Where "My calendar" stands with the database (managed by lib/sync.ts). */
  sync: SyncMeta | null
}

type CalendarData = Pick<State, 'items' | 'projects' | 'rules'>

const emptyData = (): CalendarData => ({ items: [], projects: [], rules: [] })

// ─── Pure helpers ──────────────────────────────────────────────────────

const byOrder = (a: Item, b: Item) => a.order - b.order
const listOf = (items: Item[], container: string) => items.filter((i) => i.container === container).sort(byOrder)
const sectionOf = (container: string): Section | null =>
  container.startsWith('day:') ? null : (container.split(':').pop() as Section)

/** Replace one container's list, renumbering order. */
function withList(items: Item[], container: string, list: Item[]): Item[] {
  return [...items.filter((i) => i.container !== container), ...list.map((i, order) => ({ ...i, container, order }))]
}

/** `items` with the container / order / slot they have in `places`; unchanged ones stay the same object. */
function withPlaces(items: Item[], places: Item[]): Item[] {
  const byId = new Map(places.map((i) => [i.id, i]))
  return items.map((i) => {
    const p = byId.get(i.id)
    if (!p || (p.container === i.container && p.order === i.order && p.slot === i.slot)) return i
    return { ...i, container: p.container, order: p.order, slot: p.slot }
  })
}

/** Give `ids` (in that order) the places they already hold in their list. Unchanged items stay as they are. */
function permute(items: Item[], ids: string[]): Item[] {
  const places = items.filter((i) => ids.includes(i.id)).map((i) => i.order).sort((a, b) => a - b)
  const order = new Map(ids.map((id, n) => [id, places[n]]))
  return items.map((i) => (order.has(i.id) && order.get(i.id) !== i.order ? { ...i, order: order.get(i.id)! } : i))
}

/** Write a container's rows down: every item gets the slot it is shown in, so none shifts later. */
const pinned = (items: Item[], container: string) => {
  const list = listOf(items, container)
  return withList(items, container, fromRows(list, layout(list)))
}

/** `item` added to its container: in row `slot`, else below `afterId`, else in the first free row. */
function added(items: Item[], item: Item, afterId: string | null, slot?: number): Item[] {
  const { container } = item
  const list = listOf(items, container)
  const grouped = container.startsWith('session:') || (container.startsWith('day:') && (item.type === 'routine' || item.type === 'process'))
  if (grouped) {
    const pos = afterId ? list.findIndex((i) => i.id === afterId) : -1
    const at = pos >= 0 ? pos + 1 : list.length
    return withList(items, container, [...list.slice(0, at), item, ...list.slice(at)])
  }
  const rows = layout(list)
  const after = [...rows].find(([, i]) => i.id === afterId)?.[0]
  let at = slot ?? (after === undefined ? 0 : after + 1)
  if (slot === undefined && after === undefined) while (rows.has(at)) at++
  return withList(items, container, fromRows(list, insertAt(rows, at, item)))
}

/** Text of any item, for converting between types or the system clipboard. */
function textOf(f: ItemFields): string {
  if (f.type === 'event') return `${f.start}-${f.end} ${f.title}${f.link ? ` ${f.link}` : ''}`
  if (f.type === 'session') return ''
  return f.text
}

/** Convert fields to what a container accepts. null = not allowed there (sessions in weekly/monthly cells). */
function fitFields(f: ItemFields, container: string): ItemFields | null {
  const section = sectionOf(container)
  const done = 'done' in f ? f.done : false
  if (!section) return f.type === 'goal' ? { type: 'task', text: f.text, done } : f
  if (f.type === 'session') return null
  const text = f.type === 'event' ? f.title : f.text
  if (section === 'goals') return f.type === 'goal' ? f : { type: 'goal', text, done }
  if (section === 'notes') return f.type === 'note' ? f : { type: 'note', text }
  return f.type === 'task' ? f : { type: 'task', text, done }
}

function fieldsOf(i: Item): ItemFields {
  const fields: Partial<Item> = { ...i }
  delete fields.id
  delete fields.container
  delete fields.order
  delete fields.slot
  delete fields.projectId
  return fields as ItemFields
}

/** Days routines are generated for: the month grid, plus a week either side (the mobile swipe previews). */
const viewRange = (month: Date) => {
  const weeks = monthWeeks(month)
  return { from: addDays(weeks[0][0], -7), to: addDays(weeks[weeks.length - 1][6], 7) }
}

/** Rules in the order their tasks are listed (that of their latest copy), so new copies follow it. */
function rankRules(items: Item[], rules: RoutineRule[]): RoutineRule[] {
  const latest = new Map<string, { date: string; order: number }>()
  for (const i of items) {
    if (i.type !== 'routine' || !i.ruleId) continue
    if ((latest.get(i.ruleId)?.date ?? '') < i.ruleDate!) latest.set(i.ruleId, { date: i.ruleDate!, order: i.order })
  }
  const rank = (r: RoutineRule) => latest.get(r.id)?.order ?? Number.MAX_SAFE_INTEGER
  return [...rules].sort((a, b) => rank(a) - rank(b))
}

/** Items with any missing routine copies for [from, to] added at the top of their day. */
function generateRoutines(items: Item[], rules: RoutineRule[], from: Date, to: Date): Item[] {
  const existing = new Set(items.flatMap((i) => (i.type === 'routine' && i.ruleId ? [`${i.ruleId}|${i.ruleDate}`] : [])))
  let next = items
  for (const rule of rankRules(items, rules)) {
    for (const date of ruleDates(rule, from, to)) {
      if (existing.has(`${rule.id}|${date}`)) continue
      const container = dayKey(parseISO(date))
      const list = listOf(next, container)
      const at = list.findIndex((i) => i.type !== 'routine')
      const copy: Item = {
        id: routineCopyId(rule.id, date), // same id on every device: no duplicates when synced
        container,
        order: 0,
        projectId: rule.projectId,
        type: 'routine',
        text: rule.text,
        done: false,
        repeat: rule.repeat,
        ruleId: rule.id,
        ruleDate: date,
      }
      const pos = at < 0 ? list.length : at
      next = withList(next, container, [...list.slice(0, pos), copy, ...list.slice(pos)])
    }
  }
  return next
}

/** Removing / converting a routine copy: remember the date so it isn't regenerated. */
function skipRoutineCopy(rules: RoutineRule[], item: Item | undefined): RoutineRule[] {
  if (item?.type !== 'routine' || !item.ruleId || !item.ruleDate) return rules
  return rules.map((r) => (r.id === item.ruleId ? { ...r, skip: [...r.skip, item.ruleDate!] } : r))
}

// ─── Store ─────────────────────────────────────────────────────────────

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      viewMonth: startOfMonth(new Date()),
      shiftMonth: (delta) => {
        set((s) => {
          const viewMonth = addMonths(s.viewMonth, delta)
          const viewWeek = isSameMonth(viewMonth, new Date()) ? weekStartOf(new Date()) : weekInMonth(viewMonth)
          return { viewMonth, viewWeek, editing: null }
        })
        get().ensureRoutines()
      },
      viewWeek: weekStartOf(new Date()),
      shiftWeek: (delta) => {
        set((s) => {
          const viewWeek = addWeeks(s.viewWeek, delta)
          return { viewWeek, viewMonth: monthForWeek(viewWeek), editing: null }
        })
        get().ensureRoutines()
      },
      goToToday: () => {
        set({ viewMonth: startOfMonth(new Date()), viewWeek: weekStartOf(new Date()), editing: null })
        get().ensureRoutines()
      },

      editing: null,
      startEditing: (editing) => set({ editing }),
      stopEditing: () => set({ editing: null }),

      addItem: (container, afterId, fields, projectId = null, slot) => {
        const id = crypto.randomUUID()
        const created = { ...fields, id, container, order: 0, projectId } as Item
        set((s) => ({ items: added(s.items, created, afterId, slot) }))
        return id
      },

      updateItem: (id, fields) =>
        set((s) => {
          const old = s.items.find((i) => i.id === id)
          if (!old) return {}
          let updated = { id, container: old.container, order: old.order, slot: old.slot, projectId: old.projectId, ...fields } as Item
          let rules = s.rules
          let items = s.items

          if (old.type === 'routine' && old.ruleId) {
            if (updated.type === 'routine') {
              // Keep the link (a repeat change is handled by makeRoutine), and apply
              // text edits to the rule + this and later copies.
              updated = { ...updated, ruleId: old.ruleId, ruleDate: old.ruleDate }
              if (updated.repeat === old.repeat && updated.text !== old.text) {
                const text = updated.text
                rules = rules.map((r) => (r.id === old.ruleId ? { ...r, text } : r))
                items = items.map((i) =>
                  i.type === 'routine' && i.ruleId === old.ruleId && i.ruleDate! > old.ruleDate! ? { ...i, text } : i,
                )
              }
            } else {
              rules = skipRoutineCopy(rules, old) // converted to something else: don't regenerate it
            }
          }

          items = items.map((i) => (i.id === id ? updated : i))
          return { items, rules }
        }),

      removeItem: (id) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          // A session's own tasks go with it.
          const kept = item ? pinned(s.items, item.container) : s.items // the others stay in their rows
          const items = kept.filter((i) => i.id !== id && i.container !== `session:${id}`)
          return { items, rules: skipRoutineCopy(s.rules, item) }
        }),

      toggleDone: (id) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          if (!item || !('done' in item)) return {}
          const done = !item.done
          let items = s.items.map((i) => (i.id === id ? ({ ...i, done } as Item) : i))
          // Tentative session ↔ task link: tasks checked off during a session count toward it.
          const a = s.activeSession
          if (a && item.type === 'task' && !item.container.startsWith('session:')) {
            items = items.map((i) => {
              if (i.id !== a.itemId || i.type !== 'session') return i
              const ids = (i.taskIds ?? []).filter((t) => t !== id)
              return { ...i, taskIds: done ? [...ids, id] : ids }
            })
          }
          return { items }
        }),

      setProject: (id, projectId) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          if (item?.type === 'routine' && item.ruleId) {
            // Routines: the project applies to the rule and to this and later copies.
            return {
              rules: s.rules.map((r) => (r.id === item.ruleId ? { ...r, projectId } : r)),
              items: s.items.map((i) =>
                i.id === id || (i.type === 'routine' && i.ruleId === item.ruleId && i.ruleDate! > item.ruleDate!)
                  ? { ...i, projectId }
                  : i,
              ),
            }
          }
          return { items: s.items.map((i) => (i.id === id ? { ...i, projectId } : i)) }
        }),

      moveItem: (id, container, index) =>
        set((s) => {
          const source = s.items.find((i) => i.id === id)
          if (!source) return {}
          let items = pinned(s.items, source.container)
          const item = { ...items.find((i) => i.id === id)!, slot: undefined }
          if (item.container !== container)
            items = withList(items, item.container, listOf(items, item.container).filter((i) => i.id !== id))
          const list = listOf(items, container).filter((i) => i.id !== id)
          const at = Math.max(0, Math.min(index, list.length))
          return { items: withList(items, container, [...list.slice(0, at), { ...item, container }, ...list.slice(at)]) }
        }),

      placeItem: (id, container, slot, before) =>
        set((s) => {
          const source = before.find((i) => i.id === id)
          if (!source) return {}
          let next = pinned(before, source.container)
          const item = { ...next.find((i) => i.id === id)!, container }
          if (source.container !== container)
            next = withList(next, source.container, listOf(next, source.container).filter((i) => i.id !== id))
          const list = listOf(next, container)
          const rows = dropAt(layout(list), item, slot)
          next = withList(next, container, fromRows(list.filter((i) => i.id !== id), rows))
          return { items: withPlaces(s.items, next) }
        }),
      restorePlaces: (before) => set((s) => ({ items: withPlaces(s.items, before) })),

      adaptToContainer: (id) => {
        const item = get().items.find((i) => i.id === id)
        if (!item) return
        const fitted = fitFields(fieldsOf(item), item.container)
        if (fitted && fitted.type !== item.type) get().updateItem(id, fitted)
      },

      reorderList: (ids) =>
        set((s) => {
          const byId = new Map(s.items.map((i) => [i.id, i]))
          const list = ids.flatMap((id) => byId.get(id) ?? [])
          const first = list[0]
          if (!first) return {}
          if (first.type === 'process')
            return {
              items: s.items.map((i) => {
                const rank = i.type === 'process' ? ids.indexOf(i.id) : -1
                return rank < 0 || (i as ProcessItem).rank === rank ? i : ({ ...i, rank } as Item)
              }),
            }
          // A list within one container: this day's, and for routines every later day's copies too.
          const reorder = (items: Item[], container: string, wanted: string[]) => {
            const next = permute(items.filter((i) => i.container === container), wanted)
            const changed = new Map(next.map((i) => [i.id, i]))
            return items.map((i) => changed.get(i.id) ?? i)
          }
          let items = reorder(s.items, first.container, ids)
          const date = containerDate(first.container)
          if (first.type === 'routine' && date) {
            const place = new Map(list.flatMap((i, n) => (i.type === 'routine' && i.ruleId ? [[i.ruleId, n] as const] : [])))
            const later = new Map<string, { id: string; n: number }[]>()
            for (const i of s.items) {
              const day = containerDate(i.container)
              if (i.type !== 'routine' || !i.ruleId || !place.has(i.ruleId) || !day || day <= date) continue
              later.set(i.container, [...(later.get(i.container) ?? []), { id: i.id, n: place.get(i.ruleId)! }])
            }
            for (const [container, copies] of later)
              items = reorder(items, container, copies.sort((a, b) => a.n - b.n).map((c) => c.id))
          }
          return { items }
        }),

      moveProcess: (id, date) =>
        set((s) => ({
          items: s.items.map((i) => {
            if (i.id !== id || i.type !== 'process') return i
            const change = movedProcess(i, date)
            return change ? { ...i, ...change } : i
          }),
        })),
      setPaused: (id, paused) =>
        set((s) => ({
          items: s.items.map((i) => {
            if (i.id !== id || i.type !== 'process') return i
            const start = containerDate(i.container)!
            const from = start > today() ? start : today()
            return { ...i, pauses: pausesFrom(i, from, paused ? null : from) }
          }),
        })),

      clipboard: null,
      copyItem: (id) => {
        const item = get().items.find((i) => i.id === id)
        if (!item) return
        let fields = fieldsOf(item)
        // A copy of a routine copy becomes a plain task (only the rule generates routine copies).
        if (fields.type === 'routine') fields = { type: 'task', text: fields.text, done: false }
        const text = plainText(textOf(fields))
        set({ clipboard: { fields, projectId: item.projectId, text } })
        navigator.clipboard?.writeText(text).catch(() => {})
      },
      cutItem: (id) => {
        const item = get().items.find((i) => i.id === id)
        if (!item) return
        const fields = fieldsOf(item) // cut keeps routine links: the copy is moved, not duplicated
        const text = plainText(textOf(fields))
        set({ clipboard: { fields, projectId: item.projectId, text } })
        navigator.clipboard?.writeText(text).catch(() => {})
        get().removeItem(id)
      },
      paste: (container, afterId, slot) => {
        const clip = get().clipboard
        if (!clip) return false
        const fields = fitFields(clip.fields, container)
        if (!fields) return false
        const created = { ...fields, id: crypto.randomUUID(), container, order: 0, projectId: clip.projectId } as Item
        set((s) => ({ items: added(s.items, created, afterId, slot) }))
        return true
      },

      createProject: (name, color) => {
        const id = crypto.randomUUID()
        set((s) => ({ projects: [...s.projects, { id, name, color, deleted: false }] }))
        return id
      },
      updateProject: (id, patch) => set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deleteProject: (id) => set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, deleted: true } : p)) })),
      projectPickerFor: null,
      openProjectPicker: (projectPickerFor) => set({ projectPickerFor }),
      detailsFor: null,
      openDetails: (detailsFor) => set({ detailsFor, editing: null }),

      makeRoutine: (id, repeat) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          const date = item && containerDate(item.container)
          if (item?.type !== 'routine' || !date) return {}
          let rules = s.rules
          let items = s.items
          if (item.ruleId) {
            // Repeat changed: end the old rule before this date and drop its later copies.
            const end = format(addDays(parseISO(item.ruleDate!), -1), 'yyyy-MM-dd')
            rules = rules.map((r) => (r.id === item.ruleId ? { ...r, end } : r))
            items = items.filter(
              (i) => !(i.type === 'routine' && i.ruleId === item.ruleId && i.ruleDate! > item.ruleDate! && !i.done),
            )
          }
          const rule: RoutineRule = {
            id: crypto.randomUUID(),
            text: item.text,
            repeat,
            projectId: item.projectId,
            start: date,
            end: null,
            skip: [],
          }
          items = items.map((i) => (i.id === id ? { ...item, repeat, ruleId: rule.id, ruleDate: date } : i))
          const { from, to } = viewRange(s.viewMonth)
          return { rules: [...rules, rule], items: generateRoutines(items, [rule], from, to) }
        }),

      taskToRoutine: (id, container, repeat) => {
        const item = get().items.find((i) => i.id === id)
        if (item?.type !== 'task') return
        const routines = listOf(get().items, container).filter((i) => i.type === 'routine' && i.id !== id).length
        get().moveItem(id, container, routines) // with the day's other routines, at the top
        get().updateItem(id, { type: 'routine', text: item.text, done: item.done, repeat })
        get().makeRoutine(id, repeat)
      },

      taskToProcess: (id, container) => {
        const item = get().items.find((i) => i.id === id)
        if (item?.type !== 'task') return
        get().moveItem(id, container, Infinity)
        get().updateItem(id, { type: 'process', text: item.text, progress: 0, doneOn: null })
      },

      stopRoutine: (id) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          if (item?.type !== 'routine' || !item.ruleId) return {}
          return {
            rules: s.rules.map((r) => (r.id === item.ruleId ? { ...r, end: item.ruleDate! } : r)),
            items: s.items.filter((i) => !(i.type === 'routine' && i.ruleId === item.ruleId && i.ruleDate! > item.ruleDate!)),
          }
        }),

      ensureRoutines: () =>
        set((s) => {
          const { from, to } = viewRange(s.viewMonth)
          const items = generateRoutines(s.items, s.rules, from, to)
          return items === s.items ? {} : { items }
        }),

      activeSession: null,
      startSession: (minutes, title, fromId) => {
        if (get().activeSession) return
        const from = get().items.find((i) => i.id === fromId)
        const task = from?.type === 'task' ? from : null
        const container = dayKey(new Date())
        // A task of today turns into the Stint where it is.
        const slot = task?.container === container ? [...layout(listOf(get().items, container))].find(([, i]) => i.id === task.id)?.[0] : undefined
        if (task) get().removeItem(task.id)
        const startedAt = new Date().toISOString()
        const itemId = get().addItem(container, null, {
          type: 'session',
          status: 'active',
          ...(title?.trim() ? { title: title.trim() } : {}),
          startedAt,
          endedAt: null,
          taskIds: [],
          ...(task ? { fromTask: { text: task.text, done: task.done } } : {}),
        }, from?.projectId ?? null, slot)
        set({ activeSession: { itemId, plannedMin: minutes, startedAt, pausedAt: null, pausedMs: 0, timeUpAt: null } })
      },
      pauseSession: () =>
        set((s) => (s.activeSession && !s.activeSession.pausedAt && !s.activeSession.timeUpAt
          ? { activeSession: { ...s.activeSession, pausedAt: new Date().toISOString() } }
          : {})),
      resumeSession: () =>
        set((s) => {
          const a = s.activeSession
          if (!a?.pausedAt) return {}
          return { activeSession: { ...a, pausedAt: null, pausedMs: a.pausedMs + Date.now() - Date.parse(a.pausedAt) } }
        }),
      markTimeUp: () =>
        set((s) => {
          const a = s.activeSession
          if (!a || a.plannedMin === null || a.timeUpAt || a.pausedAt) return {}
          // The exact moment it hit zero (the check may run a little late in a background tab).
          const at = Date.parse(a.startedAt) + a.pausedMs + a.plannedMin * 60_000
          return { activeSession: { ...a, timeUpAt: new Date(Math.min(at, Date.now())).toISOString() } }
        }),
      extendSession: (minutes) =>
        set((s) => {
          const a = s.activeSession
          if (!a || a.plannedMin === null) return {}
          const waited = a.timeUpAt ? Date.now() - Date.parse(a.timeUpAt) : 0
          return { activeSession: { ...a, plannedMin: a.plannedMin + minutes, pausedMs: a.pausedMs + waited, timeUpAt: null } }
        }),
      sync: null,

      finishSession: () => {
        const a = get().activeSession
        if (!a) return
        const { focusedMs } = sessionClock(a)
        const endedAt = a.timeUpAt ?? new Date().toISOString()
        const session = get().items.find((i) => i.id === a.itemId)
        set((s) => ({
          activeSession: null,
          items:
            focusedMs < MIN_SAVED_MS
              ? s.items.filter((i) => i.id !== a.itemId && i.container !== `session:${a.itemId}`) // started by accident: discard
              : s.items.map((i) =>
                  i.id === a.itemId && i.type === 'session'
                    ? { ...i, status: 'finished', endedAt, focusedMin: Math.round(focusedMs / 60_000) }
                    : i,
                ),
        }))
        // Discarded: the task it was made from comes back, in the Stint's place.
        if (focusedMs < MIN_SAVED_MS && session?.type === 'session' && session.fromTask)
          get().addItem(session.container, null, { type: 'task', ...session.fromTask }, session.projectId, session.slot)
      },
    }),
    {
      name: 'stint-prototype',
      storage: createJSONStorage(() => idbStorage), // IndexedDB: loads asynchronously (see whenHydrated)
      // Bump when the data shape changes, and migrate the saved calendar: it holds real content.
      version: 4,
      migrate: (saved, version) => {
        if (version < 3) return emptyData() as Partial<State>
        // v3 kept a sample calendar beside "My calendar" (shown one, plus the other in `stash`): keep only the user's own.
        const { dataset, stash, ...rest } = saved as Partial<State> & { dataset?: string; stash?: CalendarData | null }
        if (dataset !== 'sample') return rest
        return { ...rest, ...(stash ?? emptyData()), activeSession: null, clipboard: null }
      },
      partialize: (s) => ({
        items: s.items,
        projects: s.projects,
        rules: s.rules,
        clipboard: s.clipboard,
        activeSession: s.activeSession, // a refresh keeps the session running
        sync: s.sync,
      }),
      onRehydrateStorage: () => (state) => state?.ensureRoutines(),
    },
  ),
)

/** Resolves once the saved calendar is loaded (IndexedDB is asynchronous: until then the store holds defaults). */
export const whenHydrated = () =>
  new Promise<void>((resolve) => {
    if (useStore.persist.hasHydrated()) return resolve()
    const stop = useStore.persist.onFinishHydration(() => {
      stop()
      resolve()
    })
  })

/** Whether the saved calendar is loaded (for rendering). */
export const useHydrated = () =>
  useSyncExternalStore(useStore.persist.onFinishHydration, useStore.persist.hasHydrated)

/** Items grouped by container, each list sorted by order. */
export function groupByContainer(items: Item[]): Map<string, Item[]> {
  const map = new Map<string, Item[]>()
  for (const item of items) {
    const list = map.get(item.container)
    if (list) list.push(item)
    else map.set(item.container, [item])
  }
  for (const list of map.values()) list.sort(byOrder)
  return map
}

/** Whether an item can live in this container (sessions can't go into weekly/monthly cells). */
export const canHold = (item: Item, container: string) => fitFields(fieldsOf(item), container) !== null

/** Whether the clipboard item can be pasted into this container. */
export const canPasteInto = (clip: Clipboard | null, container: string) =>
  !!clip && fitFields(clip.fields, container) !== null

/** Is this routine copy still repeating (so "Stop repeating" applies)? */
export const isRepeating = (rules: RoutineRule[], item: Item) =>
  item.type === 'routine' && !!item.ruleId && rules.some((r) => r.id === item.ruleId && (r.end === null || r.end > item.ruleDate!))

// Week start changed (Settings): re-align the viewed week (mobile) and regenerate routines for the new grid.
useSettings.subscribe((next, prev) => {
  if (next.weekStart === prev.weekStart) return
  const s = useStore.getState()
  useStore.setState({ viewWeek: weekStartOf(addDays(s.viewWeek, 3)) })
  s.ensureRoutines()
})
