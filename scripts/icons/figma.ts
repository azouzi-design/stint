// The only file that touches the network. Pure logic lives in the other files.
import { fail, ok, type Result } from './result.ts'

const API = 'https://api.figma.com/v1'
const MAX_WAIT_SECONDS = 60
const BATCH = 50
const DOWNLOADS_AT_ONCE = 8

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

function chunks<T>(items: readonly T[], size: number): readonly (readonly T[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size))
}

/** GET one Figma API path. The token goes only in the header; a 429 waits once if the wait is short. */
async function getJson(path: string, token: string, retried = false): Promise<Result<unknown>> {
  let response: Response
  try {
    response = await fetch(`${API}${path}`, {
      headers: { 'X-Figma-Token': token },
      signal: AbortSignal.timeout(120_000),
    })
  } catch {
    return fail('could not reach Figma (network error or timeout)')
  }
  if (response.status === 403 || response.status === 401) {
    return fail('Figma rejected FIGMA_TOKEN (expired, wrong scope, or no access to the file). Make a new token.')
  }
  if (response.status === 429) {
    const wait = Number(response.headers.get('retry-after') ?? '')
    const type = response.headers.get('x-figma-rate-limit-type') ?? 'unknown'
    if (!Number.isFinite(wait) || wait > MAX_WAIT_SECONDS || retried) {
      return fail(`Figma rate limit hit; it asks to wait ${Number.isFinite(wait) ? `${wait}s` : 'an unknown time'} (limit type: ${type}). Try again later.`)
    }
    await sleep(wait * 1000)
    return getJson(path, token, true)
  }
  if (!response.ok) return fail(`Figma answered ${response.status} for ${path.split('?')[0]}`)
  try {
    return ok(await response.json())
  } catch {
    return fail('Figma sent something that is not JSON')
  }
}

/** The canvas with its category frames and icon rows (names and ids only). Depth 2, confirmed by probe. */
export const fetchCanvas = (fileKey: string, canvasId: string, token: string): Promise<Result<unknown>> =>
  getJson(`/files/${fileKey}/nodes?ids=${encodeURIComponent(canvasId)}&depth=2`, token)

/** The variants of the given icon rows, 50 rows per request. Returns the raw responses. */
export async function fetchVariantResponses(
  fileKey: string,
  rowIds: readonly string[],
  token: string,
): Promise<Result<readonly unknown[]>> {
  const responses: unknown[] = []
  for (const batch of chunks(rowIds, BATCH)) {
    const result = await getJson(`/files/${fileKey}/nodes?ids=${encodeURIComponent(batch.join(','))}&depth=1`, token)
    if (!result.ok) return result
    responses.push(result.value)
  }
  return ok(responses)
}

/** SVG text for each variant id. A null render or a non 200 download is a failure. URLs are never logged. */
export async function fetchSvgs(
  fileKey: string,
  variantIds: readonly string[],
  token: string,
): Promise<Result<Readonly<Record<string, string>>>> {
  const urls: Record<string, string> = {}
  for (const batch of chunks(variantIds, BATCH)) {
    const query = `ids=${encodeURIComponent(batch.join(','))}&format=svg&svg_include_id=false&svg_simplify_stroke=true&use_absolute_bounds=true`
    const result = await getJson(`/images/${fileKey}?${query}`, token)
    if (!result.ok) return result
    const images =
      typeof result.value === 'object' && result.value !== null && 'images' in result.value
        ? (result.value.images as Record<string, unknown>)
        : {}
    for (const id of batch) {
      const url = images[id]
      if (typeof url !== 'string') return fail(`Figma could not render variant ${id}`)
      urls[id] = url
    }
  }
  const svgs: Record<string, string> = {}
  for (const batch of chunks(Object.entries(urls), DOWNLOADS_AT_ONCE)) {
    const downloaded = await Promise.all(
      batch.map(async ([id, url]) => {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
          return response.status === 200 ? ([id, await response.text()] as const) : ([id, undefined] as const)
        } catch {
          return [id, undefined] as const
        }
      }),
    )
    for (const [id, text] of downloaded) {
      if (text === undefined) return fail(`could not download the SVG for variant ${id}`)
      svgs[id] = text
    }
  }
  return ok(svgs)
}
