// Rows are places: an item stays in the row it was written in, with empty rows around it.
// `slot` is that row, counted from the first row below a day's routine / processes rows.
import type { Item } from '../types'

/** Takes a row of its own (routines and processes in a day are grouped into one row instead). */
const hasRow = (i: Item) => !(i.container.startsWith('day:') && (i.type === 'routine' || i.type === 'process'))

/** Row → item for one container's items, given in `order`. Items without a slot (older data, new
 *  Stints) take the first free rows; two items claiming a row: the later one takes the next free one. */
export function layout(list: Item[]): Map<number, Item> {
  const rows = new Map<number, Item>()
  const put = (item: Item, from: number) => {
    let at = from
    while (rows.has(at)) at++
    rows.set(at, item)
  }
  const items = list.filter(hasRow)
  for (const i of items) if (i.slot !== undefined) put(i, i.slot)
  for (const i of items) if (i.slot === undefined) put(i, 0)
  return rows
}

/** Put `item` in row `at`; whatever is there (and the unbroken run below it) moves down one. */
export function insertAt<T>(rows: Map<number, T>, at: number, item: T): Map<number, T> {
  const next = new Map(rows)
  let carry: T | undefined = item
  for (let n = at; carry !== undefined; n++) {
    const there: T | undefined = next.get(n)
    next.set(n, carry)
    carry = there
  }
  return next
}

/** Drag within / between lists: `item` goes to row `at`. Moving down over a solid block of rows shifts
 *  that block up (a reorder); otherwise the rows in the way move down. */
export function dropAt(rows: Map<number, Item>, item: Item, at: number): Map<number, Item> {
  const next = new Map(rows)
  const from = [...next].find(([, i]) => i.id === item.id)?.[0]
  if (from !== undefined) next.delete(from)
  if (!next.has(at)) return next.set(at, item)
  if (from !== undefined && from < at && Array.from({ length: at - from }, (_, k) => from + 1 + k).every((n) => next.has(n))) {
    for (let n = from; n < at; n++) next.set(n, next.get(n + 1)!)
    return next.set(at, item)
  }
  return insertAt(next, at, item)
}

/** A container's list rewritten from its rows: `slot` and `order` follow them. Grouped items keep first place. */
export function fromRows(list: Item[], rows: Map<number, Item>): Item[] {
  const grouped = list.filter((i) => !hasRow(i))
  const placed = [...rows].sort((a, b) => a[0] - b[0]).map(([slot, item]) => ({ ...item, slot }))
  return [...grouped, ...placed]
}
