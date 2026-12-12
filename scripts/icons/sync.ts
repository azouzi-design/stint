// Entry point of `npm run icons:sync`. Everything is built in memory first; files change only at the end.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { cleanFigmaSvg } from './clean.ts'
import { fetchCanvas, fetchSvgs, fetchVariantResponses } from './figma.ts'
import { parseManifest, validateManifest } from './manifest.ts'
import { planWrites } from './plan.ts'
import { renderIconSource, renderIndex, renderNameIndex } from './render.ts'
import { fail, ok, type Result } from './result.ts'
import { listIconRows, nodeFromResponse, variantsOf, type FigmaNode } from './tree.ts'
import { pickVariant } from './variants.ts'

const dir = path.resolve(import.meta.dirname, '../../src/ui/icons')
const manifestPath = path.join(dir, 'icons.manifest.json')

const readFolder = (): Readonly<Record<string, string>> =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((file) => /\.(tsx?|txt)$/.test(file))
      .map((file) => [file, readFileSync(path.join(dir, file), 'utf8')]),
  )

async function build(): Promise<Result<Readonly<Record<string, string>>>> {
  const token = process.env.FIGMA_TOKEN
  if (token === undefined || token.trim() === '') {
    return fail('FIGMA_TOKEN is missing. Add it to .env.local (see design.md, Adding an icon).')
  }
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch {
    return fail(`could not read ${path.relative(process.cwd(), manifestPath)}`)
  }
  const manifest = parseManifest(raw)
  if (!manifest.ok) return manifest
  const resolved = validateManifest(manifest.value)
  if (!resolved.ok) return resolved
  const { fileKey, canvasId } = manifest.value.source

  const canvasResponse = await fetchCanvas(fileKey, canvasId, token)
  if (!canvasResponse.ok) return canvasResponse
  const canvas = nodeFromResponse(canvasResponse.value, canvasId)
  if (!canvas.ok) return canvas
  const rows = listIconRows(canvas.value)

  const wanted = resolved.value.map((icon) => ({ icon, row: rows.find((row) => row.name === icon.name) }))
  const missing = wanted.find((entry) => entry.row === undefined)
  if (missing) return fail(`"${missing.icon.name}" is not in the Central file (search src/ui/icons/central-index.txt)`)

  const rowIds = wanted.flatMap((entry) => (entry.row ? [entry.row.id] : []))
  const variantResponses = await fetchVariantResponses(fileKey, rowIds, token)
  if (!variantResponses.ok) return variantResponses
  const rowNodes = new Map<string, FigmaNode>()
  for (const response of variantResponses.value) {
    for (const id of rowIds) {
      const node = nodeFromResponse(response, id)
      if (node.ok) rowNodes.set(id, node.value)
    }
  }

  const picks = wanted.map(({ icon, row }) => {
    const node = row ? rowNodes.get(row.id) : undefined
    if (!node) return fail<never>(`${icon.name}: Figma did not return its variants`)
    const variants = variantsOf(node)
    const names = variants.map((variant) => variant.name)
    const outline = pickVariant(names, false)
    const solid = pickVariant(names, true)
    if (!outline.ok) return fail<never>(`${icon.name}: ${outline.error}`)
    if (!solid.ok) return fail<never>(`${icon.name}: ${solid.error}`)
    const outlineId = variants[outline.value]?.id
    const solidId = variants[solid.value]?.id
    return outlineId && solidId ? ok({ icon, outlineId, solidId }) : fail<never>(`${icon.name}: variant ids missing`)
  })
  const badPick = picks.find((pick) => !pick.ok)
  if (badPick && !badPick.ok) return badPick
  const chosen = picks.flatMap((pick) => (pick.ok ? [pick.value] : []))

  const svgs = await fetchSvgs(fileKey, chosen.flatMap((pick) => [pick.outlineId, pick.solidId]), token)
  if (!svgs.ok) return svgs

  const files: Record<string, string> = {}
  for (const { icon, outlineId, solidId } of chosen) {
    const outline = cleanFigmaSvg(svgs.value[outlineId] ?? '', false)
    if (!outline.ok) return fail(`${icon.name} (outline): ${outline.error}`)
    if (/stroke-linecap="(square|butt)"/.test(svgs.value[outlineId] ?? '')) {
      console.warn(`note: ${icon.name} has a non round line cap in Figma; it is drawn round here, check it by eye`)
    }
    const solid = cleanFigmaSvg(svgs.value[solidId] ?? '', true)
    if (!solid.ok) return fail(`${icon.name} (filled): ${solid.error}`)
    const source = renderIconSource(icon.componentName, outline.value, solid.value)
    if (!source.ok) return fail(`${icon.name}: ${source.error}`)
    files[`${icon.componentName}.tsx`] = source.value
  }
  files['index.ts'] = renderIndex(resolved.value.map((icon) => icon.componentName))
  files['central-index.txt'] = renderNameIndex(rows)
  return ok(files)
}

const built = await build()
if (!built.ok) {
  console.error(`icons:sync stopped, nothing was changed.\n${built.error}`)
  process.exit(1)
}
const plan = planWrites(readFolder(), built.value)
mkdirSync(dir, { recursive: true })
for (const { path: file, content } of plan.write) writeFileSync(path.join(dir, file), content)
for (const file of plan.remove) rmSync(path.join(dir, file))
console.log(
  `icons:sync done: ${plan.write.length} written, ${plan.remove.length} deleted, ` +
    `${Object.keys(built.value).filter((f) => f.endsWith('Icon.tsx')).length} icons.`,
)
