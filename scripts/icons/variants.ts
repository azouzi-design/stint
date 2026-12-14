import { fail, ok, type Result } from './result.ts'

/** The one Central style Stint uses (spec 0003, Key invariants). */
const STYLE = { stroke: '2', radius: '1', join: 'round' } as const

function parseVariantName(variantName: string): ReadonlyMap<string, string> {
  return new Map(
    variantName.split(',').flatMap((pair) => {
      const [key, value] = pair.split('=').map((part) => part.trim())
      return key !== undefined && value !== undefined && key !== '' ? [[key, value] as const] : []
    }),
  )
}

/** Returns the index of the single variant matching the Stint style for `filled`; zero or several is an error. */
export function pickVariant(variantNames: readonly string[], filled: boolean): Result<number> {
  const wanted = { ...STYLE, filled: filled ? 'on' : 'off' }
  const matches = variantNames.flatMap((variantName, index) => {
    const pairs = parseVariantName(variantName)
    return Object.entries(wanted).every(([key, value]) => pairs.get(key) === value) ? [index] : []
  })
  const label = `filled=${wanted.filled}, stroke=2, radius=1, join=round`
  if (matches.length === 0) return fail(`no variant matches ${label}`)
  const [first] = matches
  if (matches.length > 1 || first === undefined) return fail(`${matches.length} variants match ${label}`)
  return ok(first)
}
