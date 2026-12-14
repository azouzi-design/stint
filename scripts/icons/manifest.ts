import { toComponentName } from './names.ts'
import { fail, ok, type Result } from './result.ts'

export type ManifestIcon = {
  readonly name: string | null
  readonly componentName?: string
  readonly was?: string
  readonly note?: string
}

export type Manifest = {
  readonly source: {
    readonly fileKey: string
    readonly canvasId: string
    readonly version?: string
    readonly variant: { readonly stroke: number; readonly radius: number; readonly join: string }
  }
  readonly designFrames: readonly string[]
  readonly icons: readonly ManifestIcon[]
}

export type ResolvedIcon = { readonly name: string; readonly componentName: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseIcon(value: unknown, index: number): Result<ManifestIcon> {
  if (!isRecord(value)) return fail(`icons[${index}] is not an object`)
  const { name, componentName, was, note } = value
  if (name !== null && typeof name !== 'string') return fail(`icons[${index}].name must be a string or null`)
  if (name === null && (typeof note !== 'string' || note.trim() === '')) {
    return fail(`icons[${index}] has name null, so it needs a note saying why`)
  }
  if (typeof name === 'string' && name.trim() === '') return fail(`icons[${index}].name is empty`)
  for (const [key, field] of Object.entries({ componentName, was, note })) {
    if (field !== undefined && typeof field !== 'string') return fail(`icons[${index}].${key} must be a string`)
  }
  return ok({
    name,
    ...(typeof componentName === 'string' ? { componentName } : {}),
    ...(typeof was === 'string' ? { was } : {}),
    ...(typeof note === 'string' ? { note } : {}),
  })
}

/** Checks the parsed manifest JSON and returns it typed, or the first problem found. */
export function parseManifest(json: unknown): Result<Manifest> {
  if (!isRecord(json)) return fail('the manifest is not an object')
  const { source, designFrames, icons } = json
  if (!isRecord(source) || typeof source.fileKey !== 'string' || typeof source.canvasId !== 'string') {
    return fail('source needs a fileKey and a canvasId')
  }
  const variant = source.variant
  if (!isRecord(variant) || variant.stroke !== 2 || variant.radius !== 1 || variant.join !== 'round') {
    return fail('source.variant must be { stroke: 2, radius: 1, join: "round" }; another style needs a new spec')
  }
  if (!Array.isArray(designFrames) || !designFrames.every((frame) => typeof frame === 'string')) {
    return fail('designFrames must be a list of node ids')
  }
  if (!Array.isArray(icons)) return fail('icons must be a list')
  const parsed = icons.map(parseIcon)
  const bad = parsed.find((icon) => !icon.ok)
  if (bad && !bad.ok) return bad
  return ok({
    source: {
      fileKey: source.fileKey,
      canvasId: source.canvasId,
      ...(typeof source.version === 'string' ? { version: source.version } : {}),
      variant: { stroke: 2, radius: 1, join: 'round' },
    },
    designFrames,
    icons: parsed.flatMap((icon) => (icon.ok ? [icon.value] : [])),
  })
}

/** Resolves every pullable entry (non null name) to its component name, rejecting duplicates ignoring case. */
export function validateManifest(manifest: Manifest): Result<readonly ResolvedIcon[]> {
  const resolved: ResolvedIcon[] = []
  for (const icon of manifest.icons) {
    if (icon.name === null) continue
    const componentName = toComponentName(icon.name, icon.componentName)
    if (!componentName.ok) return fail(`${icon.name}: ${componentName.error}`)
    const clash = resolved.find(
      (other) =>
        other.componentName.toLowerCase() === componentName.value.toLowerCase() || other.name === icon.name,
    )
    if (clash) return fail(`${icon.name} and ${clash.name} both give the component name ${componentName.value}`)
    resolved.push({ name: icon.name, componentName: componentName.value })
  }
  return ok(resolved)
}
