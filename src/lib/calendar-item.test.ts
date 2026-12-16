import { describe, expect, it } from 'vitest'
import type { Item, Project } from '@/data'
import { richText } from '@/lib/rich-text'
import { calendarItemView, itemAccessibleName, tintOf } from './calendar-item'

const DAY = { kind: 'day', date: '2026-12-14' } as const
const base = { id: 'a', order: 0, projectId: null } as const

const PROJECTS: ReadonlyMap<string, Project> = new Map([
  ['p1', { id: 'p1', name: 'Product', colorKey: 'blue', deleted: false }],
  ['p2', { id: 'p2', name: 'Gone', colorKey: 'red', deleted: true }],
])

const event: Item = {
  ...base, type: 'event', placement: DAY, title: 'Planning', startMin: 540, endMin: 600, link: null, notes: null, repeat: null,
}
const stint: Item = {
  ...base, type: 'stint', placement: DAY, title: null, startMin: 540, endMin: 570, focusedMin: 30, status: 'finished', notes: null,
}
const task: Item = { ...base, type: 'task', placement: DAY, text: 'Send recap', done: false, startMin: 600 }
const routine: Item = {
  ...base, type: 'routine', placement: DAY, text: 'Stretch', done: true, repeat: 'daily', startMin: 450, ruleId: 'r', ruleDate: '2026-12-14',
}
const process: Item = {
  ...base, type: 'process', placement: DAY, text: 'Learn', progress: 40, doneOn: null, pauses: [], rank: null, startMin: 540,
}
const reminder: Item = { ...base, type: 'reminder', placement: DAY, text: 'Call', startMin: 600 }
const note: Item = {
  ...base, type: 'note', placement: DAY, title: 'Retro', body: richText('What went well', 'The handoff'), startMin: 1080,
}

describe('tintOf (AC-4)', () => {
  it('uses the project color', () => {
    expect(tintOf('p1', PROJECTS)).toBe('blue')
  })
  it('is muted with no project, an unknown project or a deleted one', () => {
    expect(tintOf(null, PROJECTS)).toBe('muted')
    expect(tintOf('missing', PROJECTS)).toBe('muted')
    expect(tintOf('p2', PROJECTS)).toBe('muted')
  })
})

describe('calendarItemView (AC-3, AC-4)', () => {
  it('draws events and Stints as blocks', () => {
    expect(calendarItemView(event, PROJECTS)).toMatchObject({ icon: 'event', kind: 'block', title: 'Planning', isUntitled: false })
    expect(calendarItemView(stint, PROJECTS)).toMatchObject({ icon: 'stint', kind: 'block' })
  })
  it('marks a null Stint title and an empty event title as untitled', () => {
    expect(calendarItemView(stint, PROJECTS)).toMatchObject({ title: '', isUntitled: true })
    expect(calendarItemView({ ...event, title: '   ' } as Item, PROJECTS).isUntitled).toBe(true)
  })
  it('picks the open or done icon for tasks and routines', () => {
    expect(calendarItemView(task, PROJECTS)).toMatchObject({ icon: 'task-open', kind: 'row' })
    expect(calendarItemView({ ...task, done: true } as Item, PROJECTS).icon).toBe('task-done')
    expect(calendarItemView(routine, PROJECTS)).toMatchObject({ icon: 'task-done', kind: 'row' })
    expect(calendarItemView({ ...routine, done: false } as Item, PROJECTS).icon).toBe('task-open')
  })
  it('switches a process icon at 100 percent', () => {
    expect(calendarItemView(process, PROJECTS).icon).toBe('process-running')
    expect(calendarItemView({ ...process, progress: 99 } as Item, PROJECTS).icon).toBe('process-running')
    expect(calendarItemView({ ...process, progress: 100 } as Item, PROJECTS).icon).toBe('process-done')
  })
  it('draws reminders as rows with the bell icon', () => {
    expect(calendarItemView(reminder, PROJECTS)).toMatchObject({ icon: 'reminder', kind: 'row' })
  })
  it('draws a note as a note row with its body on one plain line', () => {
    expect(calendarItemView(note, PROJECTS)).toMatchObject({
      icon: 'note',
      kind: 'note',
      title: 'Retro',
      bodyLine: 'What went well The handoff',
    })
  })
  it('gives only notes a body line', () => {
    for (const item of [event, stint, task, routine, process, reminder]) {
      expect(calendarItemView(item, PROJECTS).bodyLine).toBeUndefined()
    }
  })
  it('takes the tint from the item project', () => {
    expect(calendarItemView({ ...event, projectId: 'p1' } as Item, PROJECTS).tint).toBe('blue')
    expect(calendarItemView({ ...event, projectId: 'p2' } as Item, PROJECTS).tint).toBe('muted')
    expect(calendarItemView(event, PROJECTS).tint).toBe('muted')
  })
})

describe('itemAccessibleName (AC-12)', () => {
  it('says untitled for every type whose title is empty or only spaces', () => {
    for (const item of [event, stint, task, routine, process, reminder, note]) {
      for (const blank of ['', '   ']) {
        const unnamed: Item = 'text' in item ? { ...item, text: blank } : { ...item, title: blank }
        expect(itemAccessibleName(unnamed, undefined, undefined).split(', ')[1]).toBe('untitled')
      }
    }
  })
})
