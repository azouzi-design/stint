import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseThemeTokens, themeBlock } from './parse-theme'

const sample = `
:root { --not-theme: 1px; }
@theme static {
  --color-*: initial;
  --spacing: calc(1rem / 14);
  --color-background: var(--color-neutral-0);
  --text-12: calc(12rem / 14);
  --text-12--line-height: normal;
  --radius-4: calc(4rem / 14);
  @keyframes popup-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  --animate-popup-in: popup-in 120ms ease-out;
}
.after { --color-after: red; }
`

describe('themeBlock', () => {
  it('returns undefined without a theme block', () => {
    expect(themeBlock('.a { color: red; }')).toBeUndefined()
  })

  it('returns undefined when the block never closes', () => {
    expect(themeBlock('@theme { --color-a: red;')).toBeUndefined()
  })

  it('stops at the matching brace', () => {
    expect(themeBlock(sample)).not.toContain('--color-after')
  })
})

describe('parseThemeTokens', () => {
  it('lists tokens with their group, skipping resets, sub values and keyframes', () => {
    expect(parseThemeTokens(sample)).toEqual([
      { name: 'spacing', group: 'spacing' },
      { name: 'color-background', group: 'color' },
      { name: 'text-12', group: 'text' },
      { name: 'radius-4', group: 'radius' },
      { name: 'animate-popup-in', group: 'animate' },
    ])
  })

  it('returns no tokens without a theme block', () => {
    expect(parseThemeTokens('.a { --color-a: red; }')).toEqual([])
  })

  it('skips names outside the known groups', () => {
    expect(parseThemeTokens('@theme { --ease-out: linear; --color-a: red; }')).toEqual([{ name: 'color-a', group: 'color' }])
  })

  it('reads the real index.css', () => {
    const css = readFileSync(path.resolve(import.meta.dirname, '../../index.css'), 'utf8')
    const names = parseThemeTokens(css).map((token) => token.name)
    expect(names).toContain('color-project-blue-tint')
    expect(names).toContain('shadow-overlay')
    expect(names).toContain('container-popup-md')
    expect(names).not.toContain('popover')
  })
})
