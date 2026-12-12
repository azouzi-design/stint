import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseManifest, validateManifest } from './manifest.ts'
import { GENERATED_HEADER } from './render.ts'

const dir = path.resolve(import.meta.dirname, '../../src/ui/icons')
const files = readdirSync(dir)
const generated = files.filter((file) => /Icon\.tsx$/.test(file) && readFileSync(path.join(dir, file), 'utf8').startsWith(GENERATED_HEADER))
const manifest = parseManifest(JSON.parse(readFileSync(path.join(dir, 'icons.manifest.json'), 'utf8')))
const resolved = manifest.ok ? validateManifest(manifest.value) : manifest

describe('generated icon files', () => {
  it('has a valid manifest (covers: AC-7)', () => {
    expect(manifest.ok && resolved.ok).toBe(true)
  })

  it('has a file for every manifest entry and an entry for every file (covers: AC-9)', () => {
    const expected = (resolved.ok ? resolved.value : []).map((icon) => `${icon.componentName}.tsx`).sort()
    expect([...generated].sort()).toEqual(expected)
  })

  it.each(generated)('%s holds no color, and both an outline and a solid with shapes (covers: AC-9)', (file) => {
    const text = readFileSync(path.join(dir, file), 'utf8')
    expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|\bblack\b|\bwhite\b/)
    for (const part of ['outline', 'solid']) {
      const start = text.indexOf(`${part}={`)
      expect(start, `${part}={ in ${file}`).toBeGreaterThan(-1)
      expect(text.slice(start)).toMatch(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/)
    }
  })

  it('lists every icon in the index barrel (covers: AC-1)', () => {
    const barrel = readFileSync(path.join(dir, 'index.ts'), 'utf8')
    for (const file of generated) expect(barrel).toContain(`from './${file.replace('.tsx', '')}'`)
  })

  it('has one unique line per icon in the name index (covers: AC-6)', () => {
    const lines = readFileSync(path.join(dir, 'central-index.txt'), 'utf8').trimEnd().split('\n')
    const names = lines.map((line) => line.split(' | ')[0])
    expect(new Set(names).size).toBe(names.length)
    expect(lines.every((line) => line.split(' | ').length === 3)).toBe(true)
    expect(lines.filter((line) => /^clock\b/.test(line)).length).toBeGreaterThan(0)
  })
})
