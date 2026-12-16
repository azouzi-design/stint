import { describe, expect, it } from 'vitest'
import { richText } from '@/lib/rich-text'
import { applyNotePatch } from './notes'
import { deepFreeze } from './test-helpers'
import type { NoteItem } from './types'

const note: NoteItem = deepFreeze({
  type: 'note',
  id: 'n1',
  order: 0,
  projectId: null,
  placement: { kind: 'day', date: '2026-12-16' },
  title: 'Retro',
  body: richText('What went well'),
  startMin: 600,
})

describe('applyNotePatch', () => {
  it('changes the title and project, keeping the title as typed', () => {
    expect(applyNotePatch(note, { title: ' Next ', projectId: 'p1' })).toEqual({ ...note, title: ' Next ', projectId: 'p1' })
  })

  it('saves a textless body as an empty document', () => {
    const spaces = richText('   ')
    expect(applyNotePatch(note, { body: spaces }).body).toEqual(richText(''))
  })

  it('returns the same object when nothing changes', () => {
    expect(applyNotePatch(note, { title: 'Retro' })).toBe(note)
  })
})

describe('applyNotePatch bodies (spec 0012 AC-16)', () => {
  it('saves a body with text as given', () => {
    const body = richText('Next steps')
    expect(applyNotePatch(note, { body }).body).toBe(body)
  })

  it('keeps the same note when an already empty body stays empty', () => {
    const empty = deepFreeze({ ...note, body: richText('') })
    expect(applyNotePatch(empty, { body: richText('  ') })).toBe(empty)
  })
})
