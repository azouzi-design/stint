export type TokenGroup = 'color' | 'text' | 'radius' | 'shadow' | 'spacing' | 'container' | 'font' | 'animate'

export type ThemeToken = { readonly name: string; readonly group: TokenGroup }

const GROUPS: readonly TokenGroup[] = ['color', 'text', 'radius', 'shadow', 'spacing', 'container', 'font', 'animate']

/** Returns the text inside the first `@theme { ... }` block (nested braces included), or undefined. */
export function themeBlock(css: string): string | undefined {
  const start = css.search(/@theme\b[^{]*\{/)
  if (start === -1) return undefined
  const open = css.indexOf('{', start)
  const close = [...css.slice(open + 1)].reduce<{ depth: number; end: number | undefined }>(
    (acc, char, i) => {
      if (acc.end !== undefined) return acc
      const depth = char === '{' ? acc.depth + 1 : char === '}' ? acc.depth - 1 : acc.depth
      return { depth, end: depth === 0 ? open + 1 + i : undefined }
    },
    { depth: 1, end: undefined },
  ).end
  return close === undefined ? undefined : css.slice(open + 1, close)
}

const groupOf = (name: string): TokenGroup | undefined =>
  GROUPS.find((group) => name === group || name.startsWith(`${group}-`))

/** Lists the tokens a CSS file's `@theme` block defines, skipping resets, nested blocks and sub values like line heights. */
export function parseThemeTokens(css: string): readonly ThemeToken[] {
  const block = themeBlock(css)
  if (block === undefined) return []
  const topLevel = [...block].reduce<{ depth: number; text: string }>(
    (acc, char) => {
      const depth = char === '{' ? acc.depth + 1 : char === '}' ? acc.depth - 1 : acc.depth
      const keep = acc.depth === 0 && depth === 0 && char !== '}'
      return { depth, text: keep ? acc.text + char : acc.text }
    },
    { depth: 0, text: '' },
  ).text
  return [...topLevel.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)]
    .filter(([, name, value]) => value.trim() !== 'initial' && !name.includes('--'))
    .flatMap(([, name]) => {
      const group = groupOf(name)
      return group === undefined ? [] : [{ name, group }]
    })
}
