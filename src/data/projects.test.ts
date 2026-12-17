import { describe, expect, it } from 'vitest'
import { applyProjectPatch, buildProject, cleanProjectName, PROJECT_NAME_MAX, searchProjects } from './projects'
import type { Project } from './types'

const home: Project = Object.freeze({ id: 'p1', name: 'Home', colorKey: 'green', deleted: false })
const old: Project = Object.freeze({ id: 'p2', name: 'Old home', colorKey: 'pink', deleted: true })
const work: Project = Object.freeze({ id: 'p3', name: 'Work', colorKey: 'blue', deleted: false })

describe('cleanProjectName', () => {
  it('trims and cuts to the limit', () => {
    expect(cleanProjectName('  Home  ')).toBe('Home')
    expect(cleanProjectName('x'.repeat(PROJECT_NAME_MAX + 9))).toHaveLength(PROJECT_NAME_MAX)
  })
  it('gives nothing for an empty name', () => {
    expect(cleanProjectName('   ')).toBeUndefined()
  })
})

describe('buildProject', () => {
  it('builds a live project', () => {
    expect(buildProject('n', ' Reading ', 'teal')).toEqual({ id: 'n', name: 'Reading', colorKey: 'teal', deleted: false })
  })
  it('refuses an empty name', () => {
    expect(buildProject('n', ' ', 'teal')).toBeUndefined()
  })
})

describe('applyProjectPatch', () => {
  it('renames and recolors without changing the original', () => {
    expect(applyProjectPatch(home, { name: 'House', colorKey: 'red' })).toEqual({ ...home, name: 'House', colorKey: 'red' })
  })
  it('keeps the old name when the new one is empty', () => {
    expect(applyProjectPatch(home, { name: ' ' })).toBe(home)
  })
  it('returns the same object when nothing changes', () => {
    expect(applyProjectPatch(home, { name: 'Home', colorKey: 'green' })).toBe(home)
    expect(applyProjectPatch(home, {})).toBe(home)
  })
})

describe('searchProjects', () => {
  const all = [home, old, work]
  it('matches part of a name, ignoring case', () => {
    expect(searchProjects(all, ' HOM ')).toEqual([home])
  })
  it('lists every live project for an empty search and never a deleted one', () => {
    expect(searchProjects(all, '')).toEqual([home, work])
  })
})
