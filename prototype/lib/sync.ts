// Sync of "My calendar" with the database while signed in.
//
// The store stays the app's source of truth and keeps updating instantly. This layer:
//   1. on sign-in, catches up with the account. Only rows changed since this browser last synced are
//      fetched (its bookmark, `sync` in the store, saved with the calendar). Everything is reloaded the
//      first time, for another account, or after 30 days away. A new account gets this device's calendar;
//   2. watches the store and saves what changed (debounced; the running session right away). What isn't
//      saved yet is remembered in the bookmark, so changes made offline survive a reload;
//   3. applies changes made on the user's other apps (realtime), skipping its own echoes, and catches up
//      again after being away (hidden tab, sleep, lost connection): again only what changed.
// Removing a row marks it `removed_at` (a tombstone) instead of deleting it: removals then travel like any
// other change. Realtime can't filter DELETE events by user, so listening to them would send every user's
// deletes to every connected app. The database purges tombstones after 90 days.
// Conflicts: last write wins, per row.
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { useStore, whenHydrated } from '../store'
import type { ActiveSession, Item, Project, RoutineRule, SyncMeta } from '../types'
import { supabase } from './supabase'

/** This app instance: lets it recognise (and ignore) the realtime echo of its own writes. */
const ORIGIN = crypto.randomUUID()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Rows committed slightly out of order can carry an earlier `updated_at`: catch-ups re-read the last minute. */
const OVERLAP_MS = 60_000
/** A bookmark older than this reloads everything (tombstones are purged after 90 days: see the migration). */
const BOOKMARK_MAX_AGE_MS = 30 * 86_400_000
/** Ids per removal request (they travel in the URL). */
const CHUNK = 200

type Row = Record<string, unknown>
type Table = 'projects' | 'routine_rules' | 'items'
const TABLES: Table[] = ['projects', 'routine_rules', 'items'] // save order (foreign keys)
const KEY = { projects: 'projects', routine_rules: 'rules', items: 'items' } as const
const NOTHING_DIRTY: SyncMeta['dirty'] = { projects: [], routine_rules: [], items: [], active: false }

// ─── Rows ↔ store ──────────────────────────────────────────────────────
// A project id is only sent if it's a real project of this calendar (a stale clipboard can carry others).
// Every saved row says `removed_at: null`: an id that comes back (undo, a regenerated routine copy) is live again.

const projectRef = (id: string | null, projects: Set<string>) => (id && projects.has(id) ? id : null)

const projectToRow = (p: Project): Row => ({
  id: p.id,
  name: p.name,
  color: p.color,
  deleted: p.deleted,
  removed_at: null,
  origin: ORIGIN,
})
const projectFromRow = (r: Row): Project => ({
  id: r.id as string,
  name: r.name as string,
  color: r.color as string,
  deleted: r.deleted as boolean,
})

const ruleToRow = (r: RoutineRule, projects: Set<string>): Row => ({
  id: r.id,
  text: r.text,
  repeat: r.repeat,
  project_id: projectRef(r.projectId, projects),
  start_date: r.start,
  end_date: r.end,
  skip: r.skip,
  removed_at: null,
  origin: ORIGIN,
})
const ruleFromRow = (r: Row): RoutineRule => ({
  id: r.id as string,
  text: r.text as string,
  repeat: r.repeat as RoutineRule['repeat'],
  projectId: (r.project_id as string | null) ?? null,
  start: r.start_date as string,
  end: (r.end_date as string | null) ?? null,
  skip: (r.skip as string[] | null) ?? [],
})

function itemToRow(i: Item, projects: Set<string>): Row {
  const { id, container, order, projectId, type, ...fields } = i
  return {
    id,
    type,
    container,
    position: order,
    project_id: projectRef(projectId, projects),
    fields,
    removed_at: null,
    origin: ORIGIN,
  }
}
const itemFromRow = (r: Row): Item =>
  ({
    ...(r.fields as object),
    id: r.id,
    type: r.type,
    container: r.container,
    order: r.position,
    projectId: r.project_id ?? null,
  }) as Item

const activeToRow = (a: ActiveSession | null): Row => ({
  item_id: a?.itemId ?? null,
  planned_min: a?.plannedMin ?? null,
  started_at: a?.startedAt ?? null,
  paused_at: a?.pausedAt ?? null,
  paused_ms: a?.pausedMs ?? 0,
  time_up_at: a?.timeUpAt ?? null,
  origin: ORIGIN,
})
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null)
const activeFromRow = (r: Row | null): ActiveSession | null =>
  r?.item_id
    ? {
        itemId: r.item_id as string,
        plannedMin: (r.planned_min as number | null) ?? null,
        startedAt: iso(r.started_at)!,
        pausedAt: iso(r.paused_at),
        pausedMs: Number(r.paused_ms ?? 0),
        timeUpAt: iso(r.time_up_at),
      }
    : null

/** Same run of the same session (time's up aside). */
const sameRun = (a: ActiveSession, b: ActiveSession) =>
  a.itemId === b.itemId &&
  a.plannedMin === b.plannedMin &&
  a.startedAt === b.startedAt &&
  a.pausedAt === b.pausedAt &&
  a.pausedMs === b.pausedMs

// Time's up isn't saved: every app works it out from the session (start + pauses + duration) and
// alerts on its own. Saving it let an app that was behind (asleep phone, frozen tab, lost connection)
// write its old "time's up" over a newer extend: the extend was lost and its alert never came.
const onlyTimeUp = (a: ActiveSession | null, b: ActiveSession | null) =>
  !!a && !!b && !a.timeUpAt && !!b.timeUpAt && sameRun(a, b)

/** The database's running session, keeping this app's own time's up (and object) when it's the same run. */
function withLocalTimeUp(remote: ActiveSession | null): ActiveSession | null {
  const local = useStore.getState().activeSession
  if (!remote || !local || !sameRun(local, remote)) return remote
  return local.timeUpAt || !remote.timeUpAt ? local : remote
}

const fromRow = { projects: projectFromRow, routine_rules: ruleFromRow, items: itemFromRow }

/** The store's list for a table, and its rows. */
function localRows(table: Table): Map<string, Row> {
  const s = useStore.getState()
  const projects = new Set(s.projects.map((p) => p.id))
  if (table === 'projects') return new Map(s.projects.map((p) => [p.id, projectToRow(p)]))
  if (table === 'routine_rules') return new Map(s.rules.map((r) => [r.id, ruleToRow(r, projects)]))
  return new Map(s.items.map((i) => [i.id, itemToRow(i, projects)]))
}

// ─── Database reads ────────────────────────────────────────────────────

type Remote = { rows: Record<Table, Row[]>; active: ActiveSession | null }

/** A table's rows changed since `since` (tombstones included), or, without `since`, every live row.
 *  Pages past the API's 1000-row limit. */
async function fetchRows(table: Table, since: string | null): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const query = supabase!.from(table).select('*')
    const { data, error } = await (since ? query.gte('updated_at', since) : query.is('removed_at', null))
      .order('id')
      .range(from, from + 999)
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

async function loadRemote(since: string | null): Promise<Remote> {
  const [projects, routine_rules, items, active] = await Promise.all([
    fetchRows('projects', since),
    fetchRows('routine_rules', since),
    fetchRows('items', since),
    supabase!.from('active_sessions').select('*').maybeSingle(), // one small row: always read
  ])
  if (active.error) throw active.error
  return { rows: { projects, routine_rules, items }, active: activeFromRow(active.data) }
}

/** The latest `updated_at` among the rows (or `prev` if none is later). */
function latest(rows: Record<Table, Row[]>, prev: string | null): string | null {
  let best = prev
  for (const t of TABLES)
    for (const r of rows[t]) {
      const at = r.updated_at as string
      if (!best || Date.parse(at) > Date.parse(best)) best = at
    }
  return best
}

/**
 * `local` with the database's rows applied. Ids for which `keepLocal` is true (unsaved local changes)
 * keep the local version. `full`: the rows are the whole table, so local rows missing from it go
 * (except kept ones). Returns `local` itself when nothing changes.
 */
function merge<T extends { id: string }>(
  local: T[],
  rows: Row[],
  from: (r: Row) => T,
  keepLocal: (id: string) => boolean,
  full: boolean,
): T[] {
  if (!full && !rows.length) return local
  const out = new Map<string, T>()
  for (const x of local) if (!full || keepLocal(x.id)) out.set(x.id, x)
  for (const r of rows) {
    const id = r.id as string
    if (keepLocal(id)) continue
    if (r.removed_at) out.delete(id)
    else out.set(id, from(r))
  }
  return [...out.values()]
}

// ─── Sync ──────────────────────────────────────────────────────────────

type Snapshot = {
  items: Item[]
  projects: Project[]
  rules: RoutineRule[]
  active: ActiveSession | null
}
const snap = (): Snapshot => {
  const s = useStore.getState()
  return { items: s.items, projects: s.projects, rules: s.rules, active: s.activeSession }
}
const EMPTY: Snapshot = { items: [], projects: [], rules: [], active: null }

/** Starts syncing "My calendar" for this user. Returns a function that stops it. */
export async function startSync(userId: string): Promise<() => void> {
  await whenHydrated() // the saved calendar and its bookmark
  const sb = supabase!
  let stopped = false
  // Unsaved local changes, per table: id → row to upsert, or null to remove.
  const pending: Record<Table, Map<string, Row | null>> = { projects: new Map(), routine_rules: new Map(), items: new Map() }
  let activePending: Row | undefined // the running session's row, when it changed
  // What the save in progress is writing (still unsaved until it succeeds).
  let inFlight: Record<Table, Map<string, Row | null>> | null = null
  let activeInFlight = false
  // Ids saved while a catch-up was reading: what it read for them may predate the save.
  let savedDuringCatchUp: Set<string> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let flushing = false
  let applyingRemote = false

  const hasPending = () => activePending !== undefined || TABLES.some((t) => pending[t].size > 0)
  /** Local changes to this row that the database doesn't have (yet): the local version wins. */
  const unsaved = (t: Table, id: string) =>
    pending[t].has(id) || !!inFlight?.[t].has(id) || !!savedDuringCatchUp?.has(`${t}:${id}`)
  const activeUnsaved = () => activePending !== undefined || activeInFlight

  /** Write remote data (or the bookmark) into the store without it being saved back. */
  function apply(patch: Partial<ReturnType<typeof useStore.getState>>) {
    applyingRemote = true
    try {
      useStore.setState(patch)
    } finally {
      applyingRemote = false
    }
  }

  const bookmark = (): SyncMeta => {
    const meta = useStore.getState().sync
    return meta?.userId === userId ? meta : { userId, cursor: null, checkedAt: 0, dirty: NOTHING_DIRTY }
  }

  /** Save the list of unsaved ids in the bookmark, so a reload retries them. */
  function rememberDirty() {
    const ids = (t: Table) => [...new Set([...pending[t].keys(), ...(inFlight?.[t].keys() ?? [])])]
    const dirty = { projects: ids('projects'), routine_rules: ids('routine_rules'), items: ids('items'), active: activeUnsaved() }
    const meta = bookmark()
    if (JSON.stringify(dirty) !== JSON.stringify(meta.dirty)) apply({ sync: { ...meta, dirty } })
  }

  function schedule(ms: number) {
    if (stopped) return
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), ms)
  }

  /** Queue what differs between two snapshots. */
  function queueDiff(prev: Snapshot, next: Snapshot) {
    const projects = new Set(next.projects.map((p) => p.id))
    let queued = false
    const diff = <T extends { id: string }>(a: T[], b: T[], table: Table, toRow: (x: T) => Row) => {
      if (a === b) return
      const before = new Map(a.map((x) => [x.id, x]))
      for (const x of b) {
        if (before.get(x.id) !== x && UUID.test(x.id)) {
          pending[table].set(x.id, toRow(x))
          queued = true
        }
        before.delete(x.id)
      }
      for (const id of before.keys())
        if (UUID.test(id)) {
          pending[table].set(id, null)
          queued = true
        }
    }
    diff(prev.projects, next.projects, 'projects', projectToRow)
    diff(prev.rules, next.rules, 'routine_rules', (r) => ruleToRow(r, projects))
    diff(prev.items, next.items, 'items', (i) => itemToRow(i, projects))
    if (prev.active !== next.active && !onlyTimeUp(prev.active, next.active)) {
      activePending = activeToRow(next.active)
      queued = true
      schedule(0) // the other apps' timers should follow right away
    } else if (queued) schedule(400)
    if (queued) rememberDirty()
  }

  /** Queue again what a previous visit couldn't save (from the bookmark). */
  function requeue(dirty: SyncMeta['dirty']) {
    for (const t of TABLES) {
      if (!dirty[t].length) continue
      const rows = localRows(t)
      for (const id of dirty[t]) pending[t].set(id, rows.get(id) ?? null)
    }
    if (dirty.active) activePending = activeToRow(useStore.getState().activeSession)
  }

  async function flush() {
    if (stopped || !hasPending()) return
    if (flushing) return schedule(200)
    flushing = true
    const batch = Object.fromEntries(TABLES.map((t) => [t, new Map(pending[t])])) as Record<Table, Map<string, Row | null>>
    TABLES.forEach((t) => pending[t].clear())
    const active = activePending
    activePending = undefined
    inFlight = batch
    activeInFlight = active !== undefined
    try {
      for (const t of TABLES) {
        const rows = [...batch[t].values()].filter((r): r is Row => r !== null).map((r) => ({ ...r, user_id: userId }))
        if (rows.length) {
          const { error } = await sb.from(t).upsert(rows)
          if (error) throw error
        }
      }
      if (active) {
        const { error } = await sb.from('active_sessions').upsert({ user_id: userId, ...active })
        if (error) throw error
      }
      const removedAt = new Date().toISOString()
      for (const t of [...TABLES].reverse()) {
        const ids = [...batch[t]].filter(([, r]) => r === null).map(([id]) => id)
        for (let i = 0; i < ids.length; i += CHUNK) {
          const { error } = await sb
            .from(t)
            .update({ removed_at: removedAt, origin: ORIGIN })
            .in('id', ids.slice(i, i + CHUNK))
          if (error) throw error
        }
      }
      if (savedDuringCatchUp) for (const t of TABLES) for (const id of batch[t].keys()) savedDuringCatchUp.add(`${t}:${id}`)
    } catch (e) {
      console.warn('[sync] saving failed, retrying in 5 s', e)
      // Put back what didn't save, unless something newer replaced it meanwhile.
      for (const t of TABLES) for (const [id, row] of batch[t]) if (!pending[t].has(id)) pending[t].set(id, row)
      if (active && activePending === undefined) activePending = active
      schedule(5000)
    } finally {
      flushing = false
      inFlight = null
      activeInFlight = false
      rememberDirty()
    }
  }

  /**
   * Catch up with the database: only rows changed since the bookmark, or, without a recent bookmark
   * for this account, everything (local rows the database doesn't have are then dropped).
   */
  let catchingUp: Promise<void> | null = null
  const catchUp = () => (catchingUp ??= doCatchUp().finally(() => (catchingUp = null))) // one at a time

  async function doCatchUp() {
    await flush()
    if (stopped) return
    const meta = bookmark()
    const recent = meta.cursor !== null && Date.now() - meta.checkedAt < BOOKMARK_MAX_AGE_MS
    const since = recent ? new Date(Date.parse(meta.cursor!) - OVERLAP_MS).toISOString() : null
    const checkedAt = Date.now()
    savedDuringCatchUp = new Set()
    let remote: Remote
    try {
      remote = await loadRemote(since)
    } catch (e) {
      savedDuringCatchUp = null
      throw e
    }
    const s = useStore.getState()
    if (stopped) return void (savedDuringCatchUp = null)
    const keep = (t: Table) => (id: string) => unsaved(t, id)
    const full = since === null
    apply({
      projects: merge(s.projects, remote.rows.projects, projectFromRow, keep('projects'), full),
      rules: merge(s.rules, remote.rows.routine_rules, ruleFromRow, keep('routine_rules'), full),
      items: merge(s.items, remote.rows.items, itemFromRow, keep('items'), full),
      ...(activeUnsaved() ? {} : { activeSession: withLocalTimeUp(remote.active) }),
      sync: { ...bookmark(), cursor: latest(remote.rows, full ? null : meta.cursor), checkedAt },
    })
    savedDuringCatchUp = null
    useStore.getState().ensureRoutines() // copies missing from the database get saved by the watcher
  }

  // 1. Catch up.
  const meta = useStore.getState().sync
  if (meta && meta.userId !== userId) {
    // This browser's calendar belongs to another account (its session ended without signing out here):
    // never let it reach this one.
    apply({ items: [], projects: [], rules: [], activeSession: null, sync: null })
  }
  if (meta?.userId === userId) {
    requeue(meta.dirty) // changes a previous visit couldn't save (offline, closed too early)
    await catchUp()
  } else {
    const remote = await loadRemote(null)
    if (stopped) return () => {}
    const empty = TABLES.every((t) => !remote.rows[t].length)
    apply({ sync: { userId, cursor: latest(remote.rows, null), checkedAt: Date.now(), dirty: NOTHING_DIRTY } })
    if (empty && !meta) {
      // A new account, in a browser whose calendar was never synced: upload this device's calendar.
      queueDiff(EMPTY, snap())
      void flush()
    } else {
      const s = useStore.getState()
      apply({
        projects: merge(s.projects, remote.rows.projects, projectFromRow, () => false, true),
        rules: merge(s.rules, remote.rows.routine_rules, ruleFromRow, () => false, true),
        items: merge(s.items, remote.rows.items, itemFromRow, () => false, true),
        activeSession: withLocalTimeUp(remote.active),
      })
    }
  }
  if (stopped) return () => {}

  // 2. Save local changes.
  let prev = snap()
  const unsubscribe = useStore.subscribe(() => {
    const next = snap()
    const before = prev
    prev = next
    if (applyingRemote) return
    queueDiff(before, next)
  })
  useStore.getState().ensureRoutines() // copies missing from the database get saved by the watcher

  // 3. Apply changes from the user's other apps. Removals arrive as updates setting `removed_at`.
  function onChange(payload: RealtimePostgresChangesPayload<Row>) {
    if (stopped || payload.eventType === 'DELETE') return
    const row = payload.new
    if (row.origin === ORIGIN) return // our own write
    const table = payload.table as Table | 'active_sessions'
    if (table === 'active_sessions') {
      if (!activeUnsaved()) apply({ activeSession: withLocalTimeUp(activeFromRow(row)) })
      return
    }
    const id = row.id as string
    if (unsaved(table, id)) return // a newer local change is on its way
    const key = KEY[table]
    const list = useStore.getState()[key] as { id: string }[]
    if (row.removed_at) {
      if (list.some((x) => x.id === id)) apply({ [key]: list.filter((x) => x.id !== id) })
      return
    }
    const value = fromRow[table](row)
    const at = list.findIndex((x) => x.id === id)
    apply({ [key]: at < 0 ? [...list, value] : list.map((x, i) => (i === at ? value : x)) })
  }

  // Only inserts and updates, filtered to this user (see the top of this file about deletes).
  const channel = sb.channel(`sync-${userId}`)
  for (const table of [...TABLES, 'active_sessions']) {
    const filter = `user_id=eq.${userId}`
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table, filter }, onChange)
    channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table, filter }, onChange)
  }
  let connectedOnce = false
  channel.subscribe((status) => {
    if (status !== 'SUBSCRIBED') return
    if (connectedOnce) void catchUp().catch(() => {}) // reconnected: catch up on what was missed
    connectedOnce = true
  })

  // Catch up when coming back to the app after a while (sleep, lost connection, another tab).
  let hiddenAt = 0
  const onVisibility = () => {
    if (document.hidden) hiddenAt = Date.now()
    else if (hiddenAt && Date.now() - hiddenAt > 30_000) void catchUp().catch(() => {})
  }
  document.addEventListener('visibilitychange', onVisibility)
  const onOnline = () => void catchUp().catch(() => {})
  window.addEventListener('online', onOnline)

  return () => {
    stopped = true
    clearTimeout(timer)
    unsubscribe()
    void sb.removeChannel(channel)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('online', onOnline)
  }
}

/** After signing out: this device keeps no copy of the account's calendar (nor its bookmark). */
export function clearLocalCalendar() {
  useStore.setState({ items: [], projects: [], rules: [], activeSession: null, editing: null, sync: null })
}
