import { beforeEach, describe, expect, it } from 'vitest'
import { createProject, deleteProject, loadFixture, updateProject } from './actions'
import { useDataStore } from './data-store'
import { compactItems } from './fixtures/scenarios'
import { deepFreeze } from './test-helpers'

const NOW = new Date(2026, 11, 16, 10, 30)

const projects = () => useDataStore.getState().projects

describe('project actions (covers: Projects in the new style)', () => {
  beforeEach(() => loadFixture(compactItems(NOW), NOW))

  it('creates a live project and returns its id', () => {
    const before = projects().length
    const id = createProject('  Reading ', 'teal')
    expect(id).toBeDefined()
    expect(projects()).toHaveLength(before + 1)
    expect(projects().find((p) => p.id === id)).toEqual({ id, name: 'Reading', colorKey: 'teal', deleted: false })
  })

  it('adds nothing for an empty name', () => {
    const before = projects()
    expect(createProject('   ', 'red')).toBeUndefined()
    expect(projects()).toBe(before)
  })

  it('renames and recolors one project and leaves the others the same objects', () => {
    const id = createProject('Reading', 'teal') as string
    const other = createProject('Gym', 'red') as string
    deepFreeze(projects())
    const otherBefore = projects().find((p) => p.id === other)
    updateProject(id, { name: 'Books', colorKey: 'violet' })
    expect(projects().find((p) => p.id === id)).toMatchObject({ name: 'Books', colorKey: 'violet', deleted: false })
    expect(projects().find((p) => p.id === other)).toBe(otherBefore)
  })

  it('does nothing for an unknown id', () => {
    createProject('Reading', 'teal')
    const before = projects()
    updateProject('missing', { name: 'X' })
    deleteProject('missing')
    expect(projects()).toEqual(before)
  })

  it('marks a project deleted without removing it or its items', () => {
    const id = createProject('Reading', 'teal') as string
    const items = useDataStore.getState().items
    deleteProject(id)
    expect(projects().find((p) => p.id === id)).toMatchObject({ name: 'Reading', deleted: true })
    expect(useDataStore.getState().items).toBe(items)
  })
})
