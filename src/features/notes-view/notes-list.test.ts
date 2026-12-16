import { describe, expect, it } from 'vitest'
import type { NoteItem } from '@/data'
import { deepFreeze } from '@/data/test-helpers'
import { richText } from '@/lib/rich-text'
import { groupNotesByMonth, noteDateLine, noteRowLabel, resolveSelectedNote, selectionAfterDelete } from './notes-list'

const note = (id: string, date: string, patch: Partial<Pick<NoteItem, 'title' | 'body'>> = {}): NoteItem => ({
  type: 'note',
  id,
  order: 0,
  projectId: null,
  placement: { kind: 'day', date },
  startMin: 600,
  title: id,
  body: richText(''),
  ...patch,
})

const planNote = (scope: 'week' | 'month', key: string): NoteItem => ({
  type: 'note',
  id: key,
  order: 0,
  projectId: null,
  placement: { kind: 'plan', scope, key, section: 'notes' },
  startMin: null,
  title: key,
  body: richText(''),
})

const notes = deepFreeze([note('a', '2026-12-14'), planNote('month', '2026-12'), note('b', '2026-11-30')])

describe('groupNotesByMonth (AC-2)', () => {
  it('groups by the month of the day, in the order given', () => {
    expect(groupNotesByMonth(notes).map((group) => [group.month, group.label, group.notes.map((n) => n.id)])).toEqual([
      ['2026-12', 'Dec 2026', ['a', '2026-12']],
      ['2026-11', 'Nov 2026', ['b']],
    ])
  })
  it('has no groups for no notes', () => {
    expect(groupNotesByMonth([])).toEqual([])
  })
})

describe('noteRowLabel (AC-2)', () => {
  it('takes the title, then the body, then untitled', () => {
    expect(noteRowLabel(note('a', '2026-12-14', { title: 'Retro' }))).toEqual({ text: 'Retro', untitled: false })
    expect(noteRowLabel(note('a', '2026-12-14', { title: '  ', body: richText('One', 'Two') }))).toEqual({
      text: 'One Two',
      untitled: false,
    })
    expect(noteRowLabel(note('a', '2026-12-14', { title: '' }))).toEqual({ text: 'untitled', untitled: true })
  })
})

describe('noteDateLine (AC-2)', () => {
  it('names the day of a day note', () => {
    expect(noteDateLine(note('a', '2026-12-16'))).toBe('Wed 16')
  })
  it('names the week of a week Plan note, with both months when they differ', () => {
    expect(noteDateLine(planNote('week', '2026-12-14'))).toBe('Week · Dec 14 – 20')
    expect(noteDateLine(planNote('week', '2026-12-28'))).toBe('Week · Dec 28 – Jan 3')
  })
  it('names the month of a month Plan note', () => {
    expect(noteDateLine(planNote('month', '2026-12'))).toBe('Month · December')
  })
})

describe('resolveSelectedNote (AC-3, AC-12)', () => {
  it('shows the first note when none is named', () => {
    expect(resolveSelectedNote(notes, null)).toEqual({ note: notes[0], stale: false })
  })
  it('shows the named note', () => {
    expect(resolveSelectedNote(notes, 'b')).toEqual({ note: notes[2], stale: false })
  })
  it('falls back to the first and says the id is stale', () => {
    expect(resolveSelectedNote(notes, 'gone')).toEqual({ note: notes[0], stale: true })
    expect(resolveSelectedNote([], 'gone')).toEqual({ note: undefined, stale: true })
  })
})

describe('selectionAfterDelete (AC-10)', () => {
  it('takes the note below', () => {
    expect(selectionAfterDelete(notes, '2026-12')).toBe('b')
  })
  it('takes the note above when deleting the last', () => {
    expect(selectionAfterDelete(notes, 'b')).toBe('2026-12')
  })
  it('is null when the next one is the first, or none is left', () => {
    expect(selectionAfterDelete(notes, 'a')).toBeNull()
    expect(selectionAfterDelete([note('a', '2026-12-14')], 'a')).toBeNull()
    expect(selectionAfterDelete(notes, 'gone')).toBeNull()
  })
})
