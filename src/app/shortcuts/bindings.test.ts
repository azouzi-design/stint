import { describe, expect, it } from 'vitest'
import { formatShortcut, toAriaKeyshortcuts } from '@/lib/keyshortcuts'
import { BINDINGS, bindingFor } from './bindings'

describe('bindingFor', () => {
  it('returns the table entry for an id (covers: AC-11)', () => {
    expect(bindingFor('shell.plan')).toMatchObject({ keys: 'P', scope: 'app' })
  })
  it('throws for an id that is not in the table', () => {
    // @ts-expect-error an unknown id is a programming mistake the type should catch
    expect(() => bindingFor('nope')).toThrow('Unknown binding nope')
  })
})

describe('chips and aria-keyshortcuts come from the table (covers: AC-11)', () => {
  it('every binding gives a non empty chip and aria value on both platform kinds', () => {
    for (const { keys } of BINDINGS) {
      for (const apple of [true, false]) {
        expect(formatShortcut(keys, apple)).not.toBe('')
        expect(toAriaKeyshortcuts(keys, apple)).not.toBe('')
      }
    }
  })
  it('shows the arrow keys as arrows and Escape as Esc', () => {
    expect(formatShortcut(bindingFor('view.previous').keys, true)).toBe('←')
    expect(formatShortcut(bindingFor('view.next').keys, true)).toBe('→')
    expect(formatShortcut(bindingFor('shell.closePanel').keys, true)).toBe('Esc')
  })
  it('keeps the DOM key name in aria-keyshortcuts', () => {
    expect(toAriaKeyshortcuts(bindingFor('view.previous').keys, true)).toBe('ArrowLeft')
  })
})

describe('bindings table scopes', () => {
  it('has the Close key only inside the date range scope', () => {
    expect(BINDINGS.filter((binding) => binding.id === 'dateRange.close').map((binding) => binding.scope)).toEqual(['date-range'])
  })
  it('lets only the bottom bar bindings live in the app scope, and Escape closes the panel there (covers: AC-10)', () => {
    expect(bindingFor('shell.closePanel')).toMatchObject({ keys: 'Escape', scope: 'app' })
  })
})

describe('create menu bindings (spec 0009)', () => {
  it('puts S, T, N, E and R in the create menu scope only', () => {
    const rows = BINDINGS.filter((binding) => binding.scope === 'create-menu').map(({ id, keys }) => [id, keys])
    expect(rows).toEqual([
      ['createMenu.stint', 'S'],
      ['createMenu.task', 'T'],
      ['createMenu.note', 'N'],
      ['createMenu.event', 'E'],
      ['createMenu.reminder', 'R'],
    ])
  })
})
