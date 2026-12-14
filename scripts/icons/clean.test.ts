import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cleanFigmaSvg } from './clean.ts'
import { listIconRows, nodeFromResponse, variantsOf } from './tree.ts'
import { pickVariant } from './variants.ts'

const fixture = (name: string): string => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
const json = (name: string): unknown => JSON.parse(fixture(name))
const svg = (body: string, rootFill = 'none') =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="${rootFill}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`
const stroked = (extra = '') =>
  `<path d="M12 3V21" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"${extra}/>`

describe('cleanFigmaSvg on real exports', () => {
  it('keeps the three outline strokes of arrow-up-circle and no color (covers: AC-1, AC-4, AC-9)', () => {
    const result = cleanFigmaSvg(fixture('arrow-up-circle.outline.svg'), false)
    expect(result.ok && result.value.map((shape) => [shape.tag, shape.paint])).toEqual([
      ['path', 'stroke'], ['path', 'stroke'], ['path', 'stroke'],
    ])
    expect(JSON.stringify(result)).not.toMatch(/black|#[0-9a-f]{3}|rgb/i)
  })
  it('keeps the filled arrow-up-circle as one solid shape with its fill rule (covers: AC-1)', () => {
    const result = cleanFigmaSvg(fixture('arrow-up-circle.filled.svg'), true)
    expect(result.ok && result.value).toHaveLength(1)
    expect(result.ok && result.value[0]).toMatchObject({ paint: 'fill', attrs: { 'fill-rule': 'evenodd', 'clip-rule': 'evenodd' } })
  })
  it('reads the dot grid in both variants (covers: AC-4)', () => {
    const outline = cleanFigmaSvg(fixture('dot-grid-1x3-vertical.outline.svg'), false)
    const solid = cleanFigmaSvg(fixture('dot-grid-1x3-vertical.filled.svg'), true)
    expect(outline.ok && outline.value.map((s) => s.paint)).toEqual(['stroke'])
    expect(solid.ok && solid.value.map((s) => s.paint)).toEqual(['fill'])
  })
})

describe('cleanFigmaSvg on made up exports', () => {
  it('keeps a solid dot inside an outline icon as solid (covers: AC-4, AC-9)', () => {
    const dot = '<circle cx="12" cy="12" r="1" fill="black"/>'
    const result = cleanFigmaSvg(svg(stroked() + dot), false)
    expect(result.ok && result.value.map((s) => s.paint)).toEqual(['stroke', 'fill'])
  })
  it('drops a full box background rect (covers: AC-1)', () => {
    const background = '<rect width="24" height="24" fill="white"/>'
    const result = cleanFigmaSvg(svg(background + stroked()), false)
    expect(result.ok && result.value).toHaveLength(1)
  })
  it.each([
    ['a stroke width other than 2', svg(stroked().replace('stroke-width="2"', 'stroke-width="1.5"')), false],
    ['an opacity', svg(stroked(' opacity="0.5"')), false],
    ['a fill opacity', svg(stroked(' fill-opacity="0.5"')), false],
    ['a gradient', svg('<path d="M0 0H1" fill="url(#g)"/>'), true],
    ['a mask', svg('<mask id="m"><path d="M0 0H1"/></mask>' + stroked()), false],
    ['a stroke in a filled icon', svg(stroked()), true],
    ['a miter join', svg(stroked().replace('stroke-linejoin="round"', 'stroke-linejoin="miter"')), false],
    ['an unknown attribute', svg(stroked(' data-x="1"')), false],
    ['no shapes at all', svg(''), false],
  ])('fails on %s (covers: AC-2)', (_label, input, filled) => {
    expect(cleanFigmaSvg(input, filled).ok).toBe(false)
  })
  it('accepts a stroke that leaves the join out, like two straight lines (covers: AC-4)', () => {
    const lines = svg(stroked().replace(' stroke-linejoin="round"', ''))
    expect(cleanFigmaSvg(lines, false).ok).toBe(true)
  })
  it('accepts a square cap, which the wrapper draws round (covers: AC-4)', () => {
    const result = cleanFigmaSvg(svg(stroked().replace('stroke-linecap="round"', 'stroke-linecap="square"')), false)
    expect(result.ok).toBe(true)
  })
  it('applies a transform into the path data instead of failing (covers: AC-2)', () => {
    const moved = svg(`<path d="M0 0H2" fill="black" transform="translate(10 10)"/>`)
    const result = cleanFigmaSvg(moved, true)
    expect(result.ok && result.value[0]?.attrs.d).toMatch(/^M10[ ,]10/)
  })
})

describe('Figma tree readers (real trimmed responses)', () => {
  it('lists every icon row with its category and aliases (covers: AC-6)', () => {
    const canvas = nodeFromResponse(json('canvas.trimmed.json'), '7:118')
    if (!canvas.ok) throw new Error(canvas.error)
    expect(listIconRows(canvas.value)).toEqual([
      { id: '9278:26481', name: 'arrow-up-circle', aliases: ['arrow-top'], category: 'Arrows' },
      { id: '5717:58739', name: 'clock', aliases: ['time', 'timer'], category: 'Time & Date' },
      { id: '5853:15238', name: 'dot-grid-1x3-vertical', aliases: ['menu', 'drag', 'grab'], category: 'Interface General' },
    ])
  })
  it('finds the one variant per style in a real set (covers: AC-1)', () => {
    const row = nodeFromResponse(json('variants.clock.json'), '5717:58739')
    if (!row.ok) throw new Error(row.error)
    const variants = variantsOf(row.value)
    expect(variants.length).toBeGreaterThan(20)
    const names = variants.map((v) => v.name)
    const outline = pickVariant(names, false)
    const solid = pickVariant(names, true)
    expect(outline.ok && variants[outline.value]?.id).toBe('5717:58748')
    expect(solid.ok && variants[solid.value]?.id).toBe('5717:58750')
  })
  it('reports a missing node (covers: AC-2)', () => {
    expect(nodeFromResponse({ nodes: {} }, '1:1').ok).toBe(false)
    expect(nodeFromResponse(null, '1:1').ok).toBe(false)
  })
})
