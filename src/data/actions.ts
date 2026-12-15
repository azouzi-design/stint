import { toDateKey, type DateKey, type Minutes } from '@/lib/dates'
import { buildNewItem, nextOrderOn, type CreatableType } from './create'
import { useDataStore } from './data-store'
import { useSessionStore } from './session-store'
import type { Fixture } from './types'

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
