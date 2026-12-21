import type { Project, ProjectColorKey } from './types'

/** The palette a project can take, in the order the color row shows it. */
export const PROJECT_COLORS: readonly ProjectColorKey[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'violet',
  'pink',
]

/** The longest project name. */
export const PROJECT_NAME_MAX = 40

/** A name trimmed and cut to the limit; undefined when nothing is left to name it. */
export function cleanProjectName(name: string): string | undefined {
  const trimmed = name.trim().slice(0, PROJECT_NAME_MAX).trim()
  return trimmed === '' ? undefined : trimmed
}

/** A new live project, or undefined when the name is empty. */
export function buildProject(id: string, name: string, colorKey: ProjectColorKey): Project | undefined {
  const clean = cleanProjectName(name)
  return clean === undefined ? undefined : { id, name: clean, colorKey, deleted: false }
}

export interface ProjectPatch {
  readonly name?: string
  readonly colorKey?: ProjectColorKey
}

/** Renames or recolors a project. An empty name keeps the old one; nothing changing returns the same object. */
export function applyProjectPatch(project: Project, patch: ProjectPatch): Project {
  const name = patch.name === undefined ? undefined : cleanProjectName(patch.name)
  const nextName = name ?? project.name
  const nextColor = patch.colorKey ?? project.colorKey
  return nextName === project.name && nextColor === project.colorKey
    ? project
    : { ...project, name: nextName, colorKey: nextColor }
}

/** The live projects whose name contains `query`, ignoring case and spaces at the ends. */
export function searchProjects(projects: readonly Project[], query: string): readonly Project[] {
  const needle = query.trim().toLowerCase()
  return projects.filter((project) => !project.deleted && project.name.toLowerCase().includes(needle))
}
