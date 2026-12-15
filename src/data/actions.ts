import { toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { buildNewItem, nextOrderOn, type CreatableType } from './create'
import { useDataStore } from './data-store'
import { applyEventPatch, findEventSeries, type EventPatch } from './events'
import { useSessionStore } from './session-store'
import type { EventItem, Fixture } from './types'

/** Replaces all data with a fixture and sets today from `now` (for stories and tests). */
export function loadFixture(fixture: Fixture, now: Date): void {
  useDataStore.setState({
    projects: fixture.projects,
    items: fixture.items,
    rules: fixture.rules,
    emptyDays: fixture.emptyDays,
  })
  useSessionStore.setState({ today: toDateKey(now), clock: fixture.clock })
}

/** Sets today's date (the midnight timer calls this). */
export function setToday(today: DateKey): void {
  useSessionStore.setState({ today })
}

/** Adds a new untitled item of `type` on `date` at `minute` (in memory only) and returns its id. */
export function createItem(type: CreatableType, date: DateKey, minute: Minutes): string {
  const id = crypto.randomUUID()
  const { items } = useDataStore.getState()
  const item = buildNewItem(type, date, minute, id, nextOrderOn(items, date))
  useDataStore.setState({ items: [...items, item] })
  return id
}

/** The stored event behind an event id or copy id, read at the moment of a click; undefined for anything else. */
export function findEvent(id: string): EventItem | undefined {
  return findEventSeries(useDataStore.getState().items, id)
}

/** Changes one event (a copy id writes to its series). An unknown id or another type does nothing. */
export function updateEvent(id: string, patch: EventPatch): void {
  const { items } = useDataStore.getState()
  const event = findEventSeries(items, id)
  if (event === undefined) return
  const next = applyEventPatch(event, patch)
  if (next !== event) useDataStore.setState({ items: items.map((item) => (item === event ? next : item)) })
}

/** Removes one item; an event copy id removes its whole series. An unknown id does nothing. */
export function deleteItem(id: string): void {
  const { items } = useDataStore.getState()
  const target = findEventSeries(items, id)?.id ?? id
  const next = items.filter((item) => item.id !== target)
  if (next.length !== items.length) useDataStore.setState({ items: next })
}
