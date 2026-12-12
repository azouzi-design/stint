import { optimize } from 'svgo'
import { fail, ok, type Result } from './result.ts'
import type { Paint, Shape } from './render.ts'

const SHAPE_TAGS = ['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon'] as const
const KEPT_ATTRS = new Set([
  'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points', 'fill-rule', 'clip-rule',
])
// Presentation attributes we read to classify the paint and then drop (colors are never copied).
const PAINT_ATTRS = new Set(['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'])
const IGNORED_ATTRS = new Set(['xmlns', 'width', 'height', 'viewBox', 'fill', 'version'])
const FORBIDDEN_ATTRS = ['opacity', 'fill-opacity', 'stroke-opacity', 'transform', 'style', 'filter', 'mask', 'clip-path']

type Tag = { readonly name: string; readonly attrs: Readonly<Record<string, string>>; readonly closing: boolean }

function tokenize(svg: string): Result<readonly Tag[]> {
  const tags: Tag[] = []
  for (const match of svg.matchAll(/<(\/?)([A-Za-z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, slash = '', name = '', rest = ''] = match
    const attrs: Record<string, string> = {}
    for (const attr of rest.matchAll(/([\w:-]+)="([^"]*)"/g)) {
      const [, key = '', value = ''] = attr
      attrs[key] = value
    }
    tags.push({ name, attrs, closing: slash === '/' })
  }
  return tags.length === 0 ? fail('the export has no tags') : ok(tags)
}

const isFullBox = (attrs: Readonly<Record<string, string>>): boolean =>
  (attrs.x ?? '0') === '0' && (attrs.y ?? '0') === '0' && attrs.width === '24' && attrs.height === '24'

/**
 * Reduces one Figma SVG export to plain shape data. `filled` says which variant it is, because an
 * outline may only stroke at width 2 while a filled icon may not stroke at all. Never returns markup.
 */
export function cleanFigmaSvg(svg: string, filled: boolean): Result<readonly Shape[]> {
  // SVGO flattens transforms into the path data (spec 0003). Only steps that cannot merge or drop shapes.
  const optimized = optimize(svg, {
    plugins: [
      'removeComments',
      'convertTransform',
      { name: 'convertPathData', params: { floatPrecision: 3, applyTransforms: true } },
    ],
  }).data
  const tokens = tokenize(optimized)
  if (!tokens.ok) return tokens
  const root = tokens.value.find((tag) => tag.name === 'svg' && !tag.closing)
  if (!root) return fail('the export has no <svg> root')
  const rootFill = root.attrs.fill ?? 'black'

  const shapes: Shape[] = []
  for (const tag of tokens.value) {
    if (tag.closing || tag === root) continue
    if (tag.name === 'g') {
      if (Object.keys(tag.attrs).length > 0) return fail('a <g> with attributes is not part of the icon style')
      continue
    }
    if (!(SHAPE_TAGS as readonly string[]).includes(tag.name)) return fail(`<${tag.name}> is not allowed in an icon`)
    const forbidden = FORBIDDEN_ATTRS.find((attr) => attr in tag.attrs)
    if (forbidden) return fail(`"${forbidden}" is not allowed in an icon`)
    const paints = Object.values(tag.attrs).concat(rootFill)
    if (paints.some((value) => value.includes('url('))) return fail('gradients and url() paints are not allowed')

    const unknown = Object.keys(tag.attrs).find(
      (key) => !KEPT_ATTRS.has(key) && !PAINT_ATTRS.has(key) && !IGNORED_ATTRS.has(key),
    )
    if (unknown) return fail(`attribute "${unknown}" is not allowed in an icon`)

    const fill = tag.attrs.fill ?? rootFill
    const stroke = tag.attrs.stroke ?? 'none'
    const hasFill = fill !== 'none'
    const hasStroke = stroke !== 'none'
    if (tag.name === 'rect' && isFullBox(tag.attrs) && !hasStroke) continue // a background, not a shape
    if (!hasFill && !hasStroke) return fail('a shape has neither fill nor stroke')
    if (hasStroke) {
      if (filled) return fail('a filled icon must not stroke')
      if ((tag.attrs['stroke-width'] ?? '1') !== '2') {
        return fail(`stroke width ${tag.attrs['stroke-width'] ?? '1'} is not allowed, only 2`)
      }
      // Caps may differ (an open end hidden under another stroke); the wrapper draws round and sync notes it.
      // Figma leaves the join out on shapes with no corner (two straight lines), so only an explicit other join fails.
      const join = tag.attrs['stroke-linejoin']
      if (join !== undefined && join !== 'round') return fail('strokes must have round joins')
    }
    const paint: Paint = hasFill && hasStroke ? 'both' : hasStroke ? 'stroke' : 'fill'
    const kept = Object.fromEntries(Object.entries(tag.attrs).filter(([key]) => KEPT_ATTRS.has(key)))
    shapes.push({ tag: tag.name as Shape['tag'], attrs: kept, paint })
  }
  return shapes.length === 0 ? fail('the export has no shapes') : ok(shapes)
}
