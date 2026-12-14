import { parseFrameName } from './names.ts'
import { fail, ok, type Result } from './result.ts'

/** The slice of a Figma node we read. The REST JSON has far more; none of it is used. */
export type FigmaNode = {
  readonly id: string
  readonly name: string
  readonly type: string
  readonly children?: readonly FigmaNode[]
}

export type IconRow = {
  readonly id: string
  readonly name: string
  readonly aliases: readonly string[]
  readonly category: string
}

const isNode = (value: unknown): value is FigmaNode =>
  typeof value === 'object' && value !== null && 'id' in value && 'name' in value && 'type' in value

/** Pulls the node for `id` out of a `/nodes` response. */
export function nodeFromResponse(response: unknown, id: string): Result<FigmaNode> {
  const nodes = typeof response === 'object' && response !== null && 'nodes' in response ? response.nodes : undefined
  const entry = typeof nodes === 'object' && nodes !== null ? (nodes as Record<string, unknown>)[id] : undefined
  const document = typeof entry === 'object' && entry !== null && 'document' in entry ? entry.document : undefined
  return isNode(document) ? ok(document) : fail(`Figma did not return node ${id}`)
}

/**
 * Every icon in the canvas: a COMPONENT_SET directly inside a category frame (brand logos are plain
 * components without a `filled` variant, so they are not rows). The category is the frame's name.
 */
export function listIconRows(canvas: FigmaNode): readonly IconRow[] {
  return (canvas.children ?? [])
    .filter((frame) => frame.type === 'FRAME')
    .flatMap((frame) =>
      (frame.children ?? [])
        .filter((node) => node.type === 'COMPONENT_SET')
        .map((node) => ({ id: node.id, ...parseFrameName(node.name), category: frame.name })),
    )
}

export type Variant = { readonly id: string; readonly name: string }

/** The variants (components) of one icon row. */
export function variantsOf(row: FigmaNode): readonly Variant[] {
  return (row.children ?? []).filter((node) => node.type === 'COMPONENT').map(({ id, name }) => ({ id, name }))
}
