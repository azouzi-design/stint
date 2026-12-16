// Contract tests for spec 0002 (visual direction and design system v2). They read the real
// files, so they fail the moment the tokens, design.md, src/ui or the a11y config drift.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseThemeTokens, themeBlock } from '@/app/foundations/parse-theme'

const root = path.resolve(import.meta.dirname, '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

const css = read('src/index.css')
const tokens = parseThemeTokens(css)
const names = tokens.map((token) => token.name)
const namesIn = (group: string) => tokens.filter((token) => token.group === group).map((token) => token.name)

const PROJECTS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink'] as const

describe('src/index.css token set', () => {
  it('defines every semantic role, including subtle and the inverse set (covers: AC-2)', () => {
    const roles = [
      'background', 'subtle', 'card', 'muted', 'foreground', 'foreground-secondary', 'foreground-tertiary',
      'icon', 'muted-foreground', 'border', 'input', 'ring', 'inverse', 'inverse-border',
      'inverse-foreground', 'inverse-hover', 'destructive', 'success', 'warning',
    ]
    expect(names).toEqual(expect.arrayContaining(roles.map((role) => `color-${role}`)))
  })

  it('defines a base and a tint for each of the 8 projects (covers: AC-2)', () => {
    const project = namesIn('color').filter((name) => name.startsWith('color-project-'))
    expect(project).toEqual(PROJECTS.flatMap((hue) => [`color-project-${hue}`, `color-project-${hue}-tint`]))
  })

  it('keeps the three Figma tints exact and derives the other five (covers: AC-2)', () => {
    const block = themeBlock(css) ?? ''
    expect(block).toContain('--color-project-red-tint: #ffe5e5;')
    expect(block).toContain('--color-project-yellow-tint: #fef0cd;')
    expect(block).toContain('--color-project-blue-tint: #e0f0ff;')
    expect(block).toContain('--color-project-orange-tint: oklch(0.95 0.03 60);')
    expect(block).toContain('--color-project-pink: oklch(0.7 0.13 345);')
  })

  it('has exactly the v2 type sizes, radii, shadows and popup widths (covers: AC-2)', () => {
    expect(namesIn('text')).toEqual(['text-12', 'text-13', 'text-14'])
    expect(namesIn('radius')).toEqual(['radius-4', 'radius-8', 'radius-12', 'radius-16', 'radius-full'])
    expect(namesIn('shadow')).toEqual(['shadow-sm', 'shadow-overlay', 'shadow-focus'])
    expect(namesIn('container')).toEqual([
      'container-popup-sm', 'container-popup-md', 'container-popup-calendar', 'container-row-chips', 'container-panel', 'container-stint-bar', 'container-stint-bar-min',
    ])
  })

  it('uses one spacing base instead of a list of steps (covers: AC-2)', () => {
    expect(namesIn('spacing')).toEqual(['spacing'])
    expect(themeBlock(css)).toContain('--spacing: calc(1rem / 14);')
  })

  it('resets the Tailwind default namespaces so only v2 tokens exist (covers: AC-2)', () => {
    const block = themeBlock(css) ?? ''
    for (const namespace of ['color', 'text', 'radius', 'shadow', 'container']) {
      expect(block).toContain(`--${namespace}-*: initial;`)
    }
  })

  it('has none of the v1 leftovers (covers: AC-2)', () => {
    const leftovers = [
      'text-body', 'text-interactive', 'text-group-title', 'bg-button-shade', 'inset-shadow-button',
      'shadow-md', 'color-popover', 'font-geist', 'radius-2', 'radius-6', 'radius-20', 'radius-24',
    ]
    expect(names.filter((name) => leftovers.includes(name))).toEqual([])
    expect(css).not.toMatch(/--spacing-\d|@utility text-|font-geist/)
  })

  it('turns popup and menu motion off under prefers-reduced-motion (covers: AC-11)', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduced).toMatch(/--animate-popup-in:\s*none;/)
    expect(reduced).toMatch(/--animate-popup-out:\s*none;/)
  })
})

describe('src/ui uses tokens only', () => {
  const files = readdirSync(path.join(root, 'src/ui'), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.stories.tsx'))

  it('finds the component files to check', () => {
    expect(files).toEqual(expect.arrayContaining(['Button.tsx', 'PopupShell.tsx', 'Menu.tsx', 'fields.tsx']))
  })

  it.each(files)('%s has no raw values, arbitrary classes or primitives (covers: AC-3)', (file) => {
    // Line by line, like the spec's grep: a class array spanning lines is not an arbitrary `[...]` class.
    const offending = read(path.join('src/ui', file))
      .split('\n')
      .filter((line) => /#[0-9a-fA-F]{3,8}\b|rgb\(|oklch\(|\d+px|[\w:-]+-\[[^\]]*\]|neutral-/.test(line))
    expect(offending).toEqual([])
  })
})

describe('design.md', () => {
  const doc = read('design.md')

  it('has every section the spec asks for, ending with the exceptions and sync steps (covers: AC-1)', () => {
    const headings = [...doc.matchAll(/^## (.+)$/gm)].map(([, heading]) => heading)
    expect(headings).toEqual(
      expect.arrayContaining(['Type', 'Color', 'Spacing and sizes', 'Radius', 'Shadow', 'Icons', 'States', 'Motion']),
    )
    expect(headings.slice(-2)).toEqual(['Known accessibility exceptions', 'Syncing from Figma'])
  })

  it('documents the icon sizes, stroke rule, adding steps and the AI rule (covers: AC-8)', () => {
    const icons = doc.slice(doc.indexOf('## Icons'), doc.indexOf('## Components'))
    expect(icons).toMatch(/\| 24 \|/)
    expect(icons).toContain('`size / 12`')
    expect(icons).toContain('### Adding an icon')
    expect(icons).toContain('npm run icons:sync')
    expect(icons).toMatch(/never call Figma metadata/i)
  })

  it('names every color token in src/index.css, so the two cannot drift (covers: AC-1)', () => {
    const missing = namesIn('color')
      .map((name) => name.replace(/^color-/, ''))
      .filter((name) => !doc.includes(`\`${name}\``) && !doc.includes(` ${name} `))
    expect(missing).toEqual([])
  })

  it('names every type size, radius and shadow utility (covers: AC-1)', () => {
    const utilities = [
      ...namesIn('text'),
      ...namesIn('radius').map((name) => name.replace(/^radius-/, 'rounded-')),
      ...namesIn('shadow'),
    ]
    expect(utilities.filter((utility) => !doc.includes(utility))).toEqual([])
  })

  it('names the Figma source of the roles (covers: AC-1)', () => {
    expect(doc).toContain('`backgorund` (typo in Figma)')
    expect(doc).toContain('`shadow/sm`')
    expect(doc).toContain('`ds/blue/300`')
  })
})

describe('Storybook a11y config', () => {
  const preview = read('.storybook/preview.tsx')

  it('fails story tests on a11y violations (covers: AC-9)', () => {
    expect(preview).toMatch(/test:\s*'error'/)
  })

  it('disables only the color-contrast rule, with a pointer to design.md (covers: AC-9)', () => {
    const disabled = [...preview.matchAll(/\{\s*id:\s*'([^']+)',\s*enabled:\s*false\s*\}/g)].map(([, id]) => id)
    expect(disabled).toEqual(['color-contrast'])
    expect(preview).toContain('design.md')
  })
})
