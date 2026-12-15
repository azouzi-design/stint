import { describe, expect, it } from 'vitest'
import { DAY_HEIGHT, minuteToY } from '@/lib/time-grid'
import { layoutDay, layoutEntries, type LayoutEntry } from './layout'
import { task } from '@/data/test-helpers'
import type { EventItem, Item, StintItem } from '@/data'

const block = (key: string, startMin: number, endMin: number): LayoutEntry => ({
  key,
  kind: 'block',
  naturalTop: minuteToY(startMin),
  height: Math.max(20, minuteToY(endMin) - minuteToY(startMin)),
  solid: 20,
})
const row = (key: string, startMin: number): LayoutEntry => ({
  key,
  kind: 'row',
  naturalTop: minuteToY(startMin),
  height: 20,
  solid: 20,
})
const by = (placed: ReturnType<typeof layoutDay>, key: string) => {
  const found = placed.find((p) => p.key === key)
  if (found === undefined) throw new Error(`no ${key}`)
  return found
}

describe('layoutDay', () => {
  it('leaves a lone item at its time', () => {
    const [only] = layoutDay([block('a', 540, 600)])
    expect(only).toMatchObject({ top: 792, height: 88, level: 0, order: 0 })
  })

  it('stacks rows that start at the same minute downward, 4 px apart', () => {
    const placed = layoutDay([row('a', 540), row('b', 540), row('c', 540)])
    expect(placed.map((p) => p.top)).toEqual([792, 816, 840])
  })

  it('puts a row at a block start just under the block title', () => {
    const placed = layoutDay(layoutEntriesFrom([block('blk', 540, 660), row('r', 540)]))
    expect(by(placed, 'blk').top).toBe(792)
    expect(by(placed, 'r').top).toBe(792 + 20 + 4)
    expect(by(placed, 'r').level).toBe(1)
  })

  it('does not count a block ending where another starts as an overlap', () => {
    const placed = layoutDay([block('a', 540, 600), block('b', 600, 660)])
    expect(placed.map((p) => p.level)).toEqual([0, 0])
  })

  it('indents four nested blocks one level each and leaves the cap to the component', () => {
    const placed = layoutDay([block('a', 540, 720), block('b', 560, 700), block('c', 580, 690), block('d', 600, 680)])
    expect(placed.map((p) => p.level)).toEqual([0, 1, 2, 3])
    expect(placed.map((p) => p.order)).toEqual([0, 1, 2, 3])
  })

  it('stacks eight rows at 23:50 upward from 24:00', () => {
    const placed = layoutDay(Array.from({ length: 8 }, (_, i) => row(`r${i}`, 23 * 60 + 50)))
    const tops = placed.map((p) => p.top)
    expect(tops[7]).toBe(DAY_HEIGHT - 20)
    tops.slice(0, 7).forEach((top, i) => expect(top).toBe(tops[i + 1] - 24))
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(0)
  })

  it('never covers the title line of an item drawn below it', () => {
    const entries = layoutEntriesFrom([
      block('w', 540, 660),
      block('i', 600, 720),
      block('d', 570, 630),
      row('r1', 600),
      row('r2', 605),
      row('r3', 620),
    ])
    const placed = layoutDay(entries)
    placed.forEach((upper) =>
      placed
        .filter((lower) => lower.order < upper.order)
        .forEach((lower) => {
          const solid = lower.kind === 'block' ? 20 : lower.height
          const coversTitle = upper.top < lower.top + solid && upper.top + upper.height > lower.top
          expect(coversTitle).toBe(false)
        }),
    )
  })

  it('gives the same answer twice and does not change its input', () => {
    const entries = Object.freeze([block('a', 540, 600), row('b', 540)])
    expect(layoutDay(entries)).toEqual(layoutDay(entries))
  })
})

// Entries in placement order, the way `layoutEntries` sorts them (start, then taller first).
function layoutEntriesFrom(entries: readonly LayoutEntry[]): readonly LayoutEntry[] {
  return [...entries].sort((a, b) => a.naturalTop - b.naturalTop || b.height - a.height)
}

describe('layoutEntries', () => {
  const event = (id: string, startMin: number, endMin: number): EventItem => ({
    type: 'event',
    id,
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date: '2026-12-14' },
    title: id,
    startMin,
    endMin,
    link: null,
    notes: null,
    repeat: null,
  })
  const live: StintItem = {
    type: 'stint',
    id: 's',
    order: 1000,
    projectId: null,
    placement: { kind: 'day', date: '2026-12-14' },
    title: null,
    startMin: 600,
    endMin: null,
    focusedMin: 0,
    status: 'running',
    notes: null,
  }

  it('sizes events and rows, with a 20 px floor for short events', () => {
    const items: readonly Item[] = [
      event('e', 540, 600),
      event('short', 700, 705),
      task('t', '2026-12-14', { startMin: 900 }),
    ]
    const entries = layoutEntries(items)
    expect(entries.map((e) => [e.key, e.height, e.solid])).toEqual([
      ['e', 88, 20],
      ['short', 20, 20],
      ['t', 20, 20],
    ])
  })

  it('grows a live Stint to the given end', () => {
    expect(layoutEntries([live], { id: 's', endMin: 650 })[0].height).toBeCloseTo(minuteToY(50))
  })

  it('places by start, then the taller first', () => {
    const entries = layoutEntries([task('r', '2026-12-14', { startMin: 540 }), event('b', 540, 600)])
    expect(entries.map((e) => e.key)).toEqual(['b', 'r'])
  })
})
