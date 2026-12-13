import { compareDayItems, startMinOf, type Item } from '@/data'
import type { Minutes } from '@/lib/dates'
import { DAY_HEIGHT, GRID, minuteToY } from '@/lib/time-grid'

/** One item ready to be placed: where its time puts it, how tall it is, and how much of its top must stay readable. */
export interface LayoutEntry {
  /** The item id, unique within a day. */
  readonly key: string
  readonly kind: 'block' | 'row'
  readonly naturalTop: number
  readonly height: number
  /** The top part no later item may cover: a block's title line (20), a row's or note's whole height. */
  readonly solid: number
}

/** One placed item. `level` is not capped yet (the component caps it by the column width); `order` is the draw order. */
export interface PlacedItem {
  readonly key: string
  readonly kind: 'block' | 'row'
  readonly top: number
  readonly height: number
  readonly level: number
  readonly order: number
}

/** The live Stint's end for one day: the minute its block is drawn to. */
export interface LiveEnd {
  readonly id: string
  readonly endMin: Minutes
}

function blockHeight(startMin: Minutes, endMin: Minutes): number {
  return Math.max(GRID.title, minuteToY(endMin) - minuteToY(startMin))
}

/** Turns one day's items into layout entries in placement order: by start, then tallest first, then day order. */
export function layoutEntries(items: readonly Item[], liveEnd?: LiveEnd): readonly LayoutEntry[] {
  const entries = items.flatMap((item): readonly { readonly item: Item; readonly entry: LayoutEntry }[] => {
    const start = startMinOf(item)
    if (start === null) return []
    const naturalTop = minuteToY(start)
    switch (item.type) {
      case 'event':
        return [
          {
            item,
            entry: {
              key: item.id,
              kind: 'block',
              naturalTop,
              height: blockHeight(start, item.endMin),
              solid: GRID.title,
            },
          },
        ]
      case 'stint': {
        const end = item.endMin ?? (liveEnd?.id === item.id ? liveEnd.endMin : start + 1)
        return [
          {
            item,
            entry: {
              key: item.id,
              kind: 'block',
              naturalTop,
              height: blockHeight(start, end),
              solid: GRID.title,
            },
          },
        ]
      }
      case 'note':
        return [
          {
            item,
            entry: {
              key: item.id,
              kind: 'row',
              naturalTop,
              height: GRID.note,
              solid: GRID.note,
            },
          },
        ]
      case 'task':
      case 'routine':
      case 'process':
      case 'reminder':
        return [
          {
            item,
            entry: {
              key: item.id,
              kind: 'row',
              naturalTop,
              height: GRID.row,
              solid: GRID.row,
            },
          },
        ]
      case 'goal':
        return []
      default: {
        const unreachable: never = item
        return unreachable
      }
    }
  })
  return [...entries]
    .sort(
      (a, b) =>
        (startMinOf(a.item) ?? 0) - (startMinOf(b.item) ?? 0) ||
        b.entry.height - a.entry.height ||
        compareDayItems(a.item, b.item),
    )
    .map(({ entry }) => entry)
}

interface Working {
  readonly entry: LayoutEntry
  readonly top: number
  readonly level: number
}

function covers(top: number, height: number, placed: Working): boolean {
  return top < placed.top + placed.entry.solid && top + height > placed.top
}

function overlaps(
  a: { readonly top: number; readonly height: number },
  b: { readonly top: number; readonly height: number },
): boolean {
  return a.top < b.top + b.height && b.top < a.top + a.height
}

/** Moves a new item down until it covers no placed item's solid top, 4 px below the one in its way. */
function settle(top: number, height: number, placed: readonly Working[]): number {
  const blocker = placed.find((p) => covers(top, height, p))
  return blocker === undefined ? top : settle(blocker.top + blocker.entry.solid + GRID.gap, height, placed)
}

/**
 * Places one day's entries (already in placement order). Every later item is drawn on top of the earlier ones,
 * never covers an earlier item's solid top, and shifts one level right for each item it overlaps. Items pushed
 * past 24:00 stack upward from it.
 */
export function layoutDay(entries: readonly LayoutEntry[]): readonly PlacedItem[] {
  const placed = entries.reduce<readonly Working[]>((done, entry) => {
    const top = settle(entry.naturalTop, entry.height, done)
    const under = done.filter((p) => overlaps({ top, height: entry.height }, { top: p.top, height: p.entry.height }))
    const level = under.length === 0 ? 0 : 1 + Math.max(...under.map((p) => p.level))
    return [...done, { entry, top, level }]
  }, [])

  // Walk backward: the first item past 24:00 ends at 24:00, each earlier one that would hit it sits just above.
  const clamped = placed.reduceRight<{
    readonly ceiling: number
    readonly active: boolean
    readonly tops: readonly number[]
  }>(
    (state, p) => {
      const bottom = p.top + p.entry.height
      const hits = state.active ? bottom > state.ceiling : bottom > DAY_HEIGHT
      if (!hits) return { ...state, tops: [p.top, ...state.tops] }
      const top = state.ceiling - p.entry.height
      return {
        ceiling: top - GRID.gap,
        active: true,
        tops: [top, ...state.tops],
      }
    },
    { ceiling: DAY_HEIGHT, active: false, tops: [] },
  )

  return placed.map((p, order): PlacedItem => ({
    key: p.entry.key,
    kind: p.entry.kind,
    top: clamped.tops[order],
    height: p.entry.height,
    level: p.level,
    order,
  }))
}
