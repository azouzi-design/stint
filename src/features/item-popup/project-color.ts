import type { ProjectColorKey } from '@/data'

/** The CSS color of a project's dot, from its `--color-project-*` token. */
export const projectColor = (colorKey: ProjectColorKey): string => `var(--color-project-${colorKey})`
