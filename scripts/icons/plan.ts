import { GENERATED_HEADER } from './render.ts'

export type WritePlan = {
  readonly write: readonly { readonly path: string; readonly content: string }[]
  readonly remove: readonly string[]
}

const PROTECTED = new Set(['Icon.tsx', 'sizes.ts', 'Icon.typecheck.tsx'])

/**
 * Compares the folder as it is with what sync generated. Writes only what changed, and removes only
 * generated icon files (those starting with the header) that are no longer wanted.
 */
export function planWrites(
  current: Readonly<Record<string, string>>,
  next: Readonly<Record<string, string>>,
): WritePlan {
  const write = Object.entries(next)
    .filter(([path, content]) => current[path] !== content)
    .map(([path, content]) => ({ path, content }))
    .sort((a, b) => (a.path < b.path ? -1 : 1))
  const remove = Object.entries(current)
    .filter(
      ([path, content]) =>
        !(path in next) &&
        !PROTECTED.has(path) &&
        /Icon\.tsx$/.test(path) &&
        content.startsWith(GENERATED_HEADER),
    )
    .map(([path]) => path)
    .sort()
  return { write, remove }
}
