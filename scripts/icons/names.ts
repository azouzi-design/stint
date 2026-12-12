import { fail, ok, type Result } from './result.ts'

export type ParsedFrameName = { readonly name: string; readonly aliases: readonly string[] }

/** Splits a Figma icon frame name (`clock, time, timer`) into its primary name and aliases. */
export function parseFrameName(frameName: string): ParsedFrameName {
  const [name = '', ...rest] = frameName.split(',').map((part) => part.trim())
  return { name, aliases: rest.filter((alias) => alias !== '') }
}

const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*Icon$/

/** Turns a Central name (`dot-grid-1x3-vertical`) into a component name (`DotGrid1x3VerticalIcon`). */
export function toComponentName(name: string, override?: string): Result<string> {
  if (override !== undefined) {
    return COMPONENT_NAME.test(override)
      ? ok(override)
      : fail(`componentName "${override}" must match ^[A-Z][A-Za-z0-9]*Icon$`)
  }
  const parts = name.split(/[^A-Za-z0-9]+/).filter((part) => part !== '')
  if (parts.length === 0) return fail(`"${name}" has no letters or digits to make a component name from`)
  const base = parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('')
  const componentName = `${base}Icon`
  return COMPONENT_NAME.test(componentName)
    ? ok(componentName)
    : fail(`"${name}" gives "${componentName}", which is not a valid component name; set componentName in the manifest`)
}
