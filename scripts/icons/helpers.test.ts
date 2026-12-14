import { describe, expect, it } from 'vitest'
import { parseFrameName, toComponentName } from './names.ts'
import { pickVariant } from './variants.ts'
import { parseManifest, validateManifest, type Manifest } from './manifest.ts'
import { GENERATED_HEADER, renderIconSource, renderIndex, renderNameIndex, type Shape } from './render.ts'
import { planWrites } from './plan.ts'

describe('parseFrameName', () => {
  it('splits on the first comma and trims (covers: AC-1, AC-6)', () => {
    expect(parseFrameName('clock, time, timer')).toEqual({ name: 'clock', aliases: ['time', 'timer'] })
    expect(parseFrameName('chain-link-1,url')).toEqual({ name: 'chain-link-1', aliases: ['url'] })
    expect(parseFrameName('heart')).toEqual({ name: 'heart', aliases: [] })
  })
})

describe('toComponentName', () => {
  it('capitalizes each part and adds Icon (covers: AC-1)', () => {
    expect(toComponentName('dot-grid-1x3-vertical')).toEqual({ ok: true, value: 'DotGrid1x3VerticalIcon' })
    expect(toComponentName('clock')).toEqual({ ok: true, value: 'ClockIcon' })
  })
  it('rejects a leading digit unless an override is given (covers: AC-2)', () => {
    expect(toComponentName('3d-box').ok).toBe(false)
    expect(toComponentName('3d-box', 'ThreeDBoxIcon')).toEqual({ ok: true, value: 'ThreeDBoxIcon' })
  })
  it('rejects an override that does not match the pattern (covers: AC-2)', () => {
    expect(toComponentName('clock', 'clock').ok).toBe(false)
    expect(toComponentName('clock', 'ClockIc').ok).toBe(false)
  })
})

describe('pickVariant', () => {
  const names = [
    'filled=off, stroke=2, radius=1, join=round',
    'filled=on, stroke=2, radius=1, join=round',
    'filled=off, stroke=1, radius=1, join=round',
    'join=miter, radius=1, stroke=2, filled=off',
  ]
  it('picks the one variant that matches, in any key order (covers: AC-1)', () => {
    expect(pickVariant(names, false)).toEqual({ ok: true, value: 0 })
    expect(pickVariant(names, true)).toEqual({ ok: true, value: 1 })
    expect(pickVariant(['join=round, radius=1, stroke=2, filled=on'], true)).toEqual({ ok: true, value: 0 })
  })
  it('fails on a missing or doubled match (covers: AC-2)', () => {
    expect(pickVariant(names.slice(2), true).ok).toBe(false)
    expect(pickVariant([names[0] ?? '', names[0] ?? ''], false).ok).toBe(false)
  })
})

describe('manifest', () => {
  const base = {
    source: { fileKey: 'k', canvasId: '7:118', variant: { stroke: 2, radius: 1, join: 'round' } },
    designFrames: [],
  }
  const manifestOf = (icons: unknown): Manifest => {
    const parsed = parseManifest({ ...base, icons })
    if (!parsed.ok) throw new Error(parsed.error)
    return parsed.value
  }

  it('resolves names to component names and skips null names (covers: AC-7)', () => {
    const manifest = manifestOf([{ name: 'clock' }, { name: null, note: 'no match in Central' }])
    expect(validateManifest(manifest)).toEqual({ ok: true, value: [{ name: 'clock', componentName: 'ClockIcon' }] })
  })
  it('needs a note on a null name (covers: AC-7)', () => {
    expect(parseManifest({ ...base, icons: [{ name: null }] }).ok).toBe(false)
  })
  it('rejects duplicate component names ignoring case (covers: AC-2)', () => {
    const manifest = manifestOf([{ name: 'clock' }, { name: 'Clock', componentName: 'CLOCKIcon' }])
    expect(validateManifest(manifest).ok).toBe(false)
  })
  it('rejects another style (covers: AC-1)', () => {
    const other = { ...base, source: { ...base.source, variant: { stroke: 1, radius: 1, join: 'round' } }, icons: [] }
    expect(parseManifest(other).ok).toBe(false)
  })
})

describe('renderIconSource', () => {
  const stroke: Shape = { tag: 'path', attrs: { d: 'M12 7V12' }, paint: 'stroke' }
  const dot: Shape = { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1' }, paint: 'fill' }
  const solid: Shape = { tag: 'path', attrs: { d: 'M2 2H10', 'fill-rule': 'evenodd' }, paint: 'fill' }

  it('writes the exact file text, with a solid part keeping its fill (covers: AC-1, AC-4)', () => {
    const result = renderIconSource('ClockIcon', [stroke, dot], [solid])
    expect(result).toEqual({
      ok: true,
      value: [
        GENERATED_HEADER,
        "import { IconSvg, type IconProps } from './Icon'",
        '',
        'export function ClockIcon({ filled = false, ...props }: IconProps) {',
        '  return (',
        '    <IconSvg',
        '      filled={filled}',
        '      outline={<><path d="M12 7V12" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /></>}',
        '      solid={<path d="M2 2H10" fillRule="evenodd" />}',
        '      {...props}',
        '    />',
        '  )',
        '}',
        '',
      ].join('\n'),
    })
  })
  it('is the same text on a second run (covers: AC-1)', () => {
    expect(renderIconSource('ClockIcon', [stroke], [solid])).toEqual(renderIconSource('ClockIcon', [stroke], [solid]))
  })
  it('never writes a color (covers: AC-9)', () => {
    const result = renderIconSource('ClockIcon', [stroke, dot], [solid])
    expect(result.ok && /#[0-9a-f]{3}|black|white|rgb\(/i.test(result.value)).toBe(false)
  })
  it('fails when a variant has no shapes or a value is unsafe (covers: AC-2, AC-9)', () => {
    expect(renderIconSource('ClockIcon', [], [solid]).ok).toBe(false)
    expect(renderIconSource('ClockIcon', [stroke], []).ok).toBe(false)
    expect(renderIconSource('ClockIcon', [{ ...stroke, attrs: { d: '"/><script' } }], [solid]).ok).toBe(false)
    expect(renderIconSource('ClockIcon', [stroke], [stroke]).ok).toBe(false)
  })
})

describe('renderIndex and renderNameIndex', () => {
  it('sorts by code point, not by locale (covers: AC-1)', () => {
    expect(renderIndex(['ZIcon', 'aIcon', 'BIcon'])).toBe(
      `${GENERATED_HEADER}\nexport { BIcon } from './BIcon'\nexport { ZIcon } from './ZIcon'\nexport { aIcon } from './aIcon'\n`,
    )
  })
  it('writes one sorted line per icon and cleans pipes (covers: AC-6)', () => {
    const text = renderNameIndex([
      { name: 'timer', aliases: [], category: 'Time' },
      { name: 'clock', aliases: ['time', 'a|b'], category: 'Time & Date' },
      { name: 'clock', aliases: ['time'], category: 'Time & Date' },
    ])
    expect(text).toBe('clock | time, a b | Time & Date\ntimer |  | Time\n')
  })
})

describe('planWrites', () => {
  const generated = (body: string) => `${GENERATED_HEADER}\n${body}`
  it('writes what changed and removes only stale generated icon files (covers: AC-1)', () => {
    const plan = planWrites(
      {
        'ClockIcon.tsx': generated('same'),
        'OldIcon.tsx': generated('stale'),
        'HandMadeIcon.tsx': 'export const x = 1',
        'Icon.tsx': generated('wrapper'),
        'sizes.ts': 'x',
      },
      { 'ClockIcon.tsx': generated('same'), 'HeartIcon.tsx': generated('new') },
    )
    expect(plan).toEqual({ write: [{ path: 'HeartIcon.tsx', content: generated('new') }], remove: ['OldIcon.tsx'] })
  })
  it('does nothing when nothing changed (covers: AC-1)', () => {
    const files = { 'ClockIcon.tsx': generated('same') }
    expect(planWrites(files, files)).toEqual({ write: [], remove: [] })
  })
})
