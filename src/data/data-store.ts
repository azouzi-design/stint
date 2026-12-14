import { create } from 'zustand'
import { bootFixture } from './boot'
import type { DateKey, Item, Project, RoutineRule } from './types'

export interface DataState {
  readonly projects: readonly Project[]
  readonly items: readonly Item[]
  readonly rules: readonly RoutineRule[]
  readonly emptyDays: readonly DateKey[]
}

/** Items, routine rules and projects. Screens read it through the hooks in `hooks.ts`, never directly. */
export const useDataStore = create<DataState>()(() => ({
  projects: bootFixture.projects,
  items: bootFixture.items,
  rules: bootFixture.rules,
  emptyDays: bootFixture.emptyDays,
}))
