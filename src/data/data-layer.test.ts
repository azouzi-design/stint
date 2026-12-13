import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadFixture, setToday } from './actions'
import { useDataStore } from './data-store'
import { buildFixtures } from './fixtures/build-fixtures'
import { selectItemsInRange, selectStint } from './selectors'
import { useSessionStore } from './session-store'

const NOW = new Date(2026, 11, 16, 10, 30)

describe('stores', () => {
  it('start from a fixture built at load, with no setup', () => {
    expect(useDataStore.getState().items.length).toBeGreaterThan(0)
    expect(useSessionStore.getState().today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('loadFixture fills both stores and sets today from now', () => {
    const fixture = buildFixtures(NOW, { stint: 'paused' })
    loadFixture(fixture, NOW)
    expect(useDataStore.getState().items).toBe(fixture.items)
    expect(useDataStore.getState().projects).toBe(fixture.projects)
    expect(useSessionStore.getState()).toMatchObject({ today: '2026-12-16', clock: fixture.clock })
  })

  it('setToday moves today without touching items', () => {
    loadFixture(buildFixtures(NOW), NOW)
    const before = useDataStore.getState().items
    setToday('2026-12-17')
    expect(useSessionStore.getState().today).toBe('2026-12-17')
    expect(useDataStore.getState().items).toBe(before)
  })

  it('a clock update replaces only the session slice, so item readers see the same data', () => {
    const fixture = buildFixtures(NOW)
    loadFixture(fixture, NOW)
    const { items, rules } = useDataStore.getState()
    useSessionStore.setState({ clock: fixture.clock === null ? null : { ...fixture.clock, plannedMin: 25 } })
    expect(useDataStore.getState().items).toBe(items)
    expect(useDataStore.getState().rules).toBe(rules)
    expect(selectItemsInRange({ items, rules }, '2026-12-16', '2026-12-16', '2026-12-16').get('2026-12-16')).toEqual(
      selectItemsInRange(useDataStore.getState(), '2026-12-16', '2026-12-16', '2026-12-16').get('2026-12-16'),
    )
  })

  it('serves the live Stint from both stores', () => {
    loadFixture(buildFixtures(NOW), NOW)
    const stint = selectStint(useDataStore.getState(), useSessionStore.getState().clock)
    expect(stint?.item.status).toBe('running')
    expect(stint?.clock.stintId).toBe(stint?.item.id)
  })
})

describe('what the data layer may touch', () => {
  const dir = import.meta.dirname
  const files = (path: string): readonly string[] =>
    readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(path, entry.name)) : [join(path, entry.name)],
    )
  const sources = files(dir).filter((file) => /\.tsx?$/.test(file) && !/\.test\.ts$/.test(file))

  it('never reads or writes browser storage or the prototype', () => {
    const offenders = sources.filter((file) =>
      /localStorage|sessionStorage|indexedDB|idb-keyval|document\.cookie|prototype/.test(readFileSync(file, 'utf8')),
    )
    expect(offenders).toEqual([])
  })

  it('uses only invented, generic content: only example.com email addresses and links', () => {
    const text = sources.map((file) => readFileSync(file, 'utf8')).join('\n')
    const emails = text.match(/[\w.]+@[\w.]+\.\w+/g) ?? []
    expect(emails.filter((email) => !email.endsWith('@example.com'))).toEqual([])
    const links = text.match(/https?:\/\/[^\s'"`)]+/g) ?? []
    expect(links.filter((link) => !link.startsWith('https://example.com/'))).toEqual([])
  })
})
