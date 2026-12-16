import { describe, expect, it } from 'vitest'
import type { Item, Project, StintItem } from '@/data'
import { richText } from '@/lib/rich-text'
import { calendarItemView, itemAccessibleName, stintFacts, tintOf, rowFacts } from './calendar-item'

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
  ...base, type: 'routine', placement: DAY, text: 'Stretch', done: true, repeat: 'daily', startMin: 450, ruleId: 'r', ruleDate: '2026-12-14', remind: false,
}
const process: Item = {
  ...base, type: 'process', placement: DAY, text: 'Learn', progress: 40, doneOn: null, pauses: [], rank: null, startMin: 540, remind: false,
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
        if (item.type === 'reminder') continue
        const unnamed: Item = 'text' in item ? { ...item, text: blank } : { ...item, title: blank }
        expect(itemAccessibleName(unnamed, undefined).split(', ')[1]).toBe('untitled')
      }
    }
  })
})

const block = stint as StintItem
const finished: StintItem = { ...block, title: 'Write the research brief', endMin: 590, focusedMin: 47 }
const running: StintItem = { ...block, startMin: 605, endMin: null, focusedMin: 0, status: 'running' }
const paused: StintItem = { ...running, status: 'paused' }

describe('rowFacts (spec 0012 AC-1 to AC-5)', () => {
  it('gives a task a checkbox and no chips', () => {
    expect(rowFacts(task)).toMatchObject({ check: 'open', done: false, chips: [], timeLabel: undefined })
    expect(rowFacts({ ...task, done: true } as Item)).toMatchObject({ check: 'done', done: true, spoken: ['done'] })
  })

  it('gives a routine its repeat letter, then a bell when it reminds', () => {
    for (const [repeat, letter] of [['daily', 'D'], ['weekly', 'W'], ['monthly', 'M']]) {
      expect(rowFacts({ ...routine, repeat } as Item).chips).toEqual([{ kind: 'repeat', letter }])
    }
    expect(rowFacts({ ...routine, remind: true } as Item).chips.map((chip) => chip.kind)).toEqual(['repeat', 'bell'])
  })

  it('gives a process its percentage and no checkbox, struck through at 100', () => {
    expect(rowFacts(process)).toMatchObject({ check: undefined, done: false, chips: [{ kind: 'percent', label: '40%' }] })
    expect(rowFacts({ ...process, progress: 100 } as Item)).toMatchObject({ done: true, spoken: ['100%', 'done'] })
  })

  it('gives events, Stints and notes no checkbox, chips or time', () => {
    for (const item of [event, stint, note]) {
      expect(rowFacts(item)).toEqual({ check: undefined, done: false, chips: [], timeLabel: undefined, spoken: [] })
    }
  })

  it('gives a task no bell and a process its bell after the percentage (AC-4)', () => {
    expect(rowFacts(task).chips).toEqual([])
    expect(rowFacts({ ...process, remind: true } as Item).chips.map((chip) => chip.kind)).toEqual(['percent', 'bell'])
  })

  it('gives a reminder its time', () => {
    expect(rowFacts(reminder)).toMatchObject({ timeLabel: '10:00', chips: [] })
  })
})

describe('row names (spec 0012 AC-7)', () => {
  it('reads each state in order', () => {
    expect(itemAccessibleName({ ...routine, remind: true } as Item, 'Home')).toBe(
      'Routine, Stretch, 07:30, done, daily, reminder on, Home',
    )
    expect(itemAccessibleName({ ...process, progress: 62, remind: true } as Item, undefined)).toBe(
      'Process, Learn, 09:00, 62%, reminder on',
    )
    expect(itemAccessibleName({ ...reminder, text: '  ' } as Item, undefined)).toBe('Reminder, 10:00')
    expect(itemAccessibleName(reminder, 'Home')).toBe('Reminder, Call, 10:00, Home')
    expect(itemAccessibleName({ ...task, done: true } as Item, 'Home')).toBe('Task, Send recap, 10:00, done, Home')
    expect(itemAccessibleName({ ...process, progress: 100 } as Item, undefined)).toBe('Process, Learn, 09:00, 100%, done')
    expect(calendarItemView({ ...reminder, text: '' } as Item, PROJECTS)).toMatchObject({ title: 'Reminder', isUntitled: true })
  })
})

describe('stintFacts', () => {
  it('reads a finished Stint: its focused time and tasks', () => {
    expect(stintFacts(finished, { done: 1, total: 3 })).toEqual({
      tone: 'default',
      focusedLabel: '47m',
      focusedSpoken: '47m focused',
      tasksLabel: '1/3',
      tasksSpoken: '1 of 3 tasks done',
    })
  })

  it('leaves out a zero focused time and an empty task list', () => {
    expect(stintFacts({ ...finished, focusedMin: 0 }, { done: 0, total: 0 })).toEqual({
      tone: 'default',
      focusedLabel: undefined,
      focusedSpoken: undefined,
      tasksLabel: undefined,
      tasksSpoken: undefined,
    })
    expect(stintFacts(finished, undefined).tasksLabel).toBeUndefined()
  })

  it('shows the live time beside the timecap, or alone without one', () => {
    expect(stintFacts(running, undefined, { focusedMin: 22, plannedMin: 50 })).toMatchObject({
      tone: 'running',
      focusedLabel: '22m/50m',
      focusedSpoken: '22m of 50m focused',
    })
    expect(stintFacts(paused, undefined, { focusedMin: 0, plannedMin: null })).toMatchObject({
      tone: 'paused',
      focusedLabel: '0m',
      focusedSpoken: '0m focused',
    })
  })

  it('gives a live Stint with no clock a tone but no focused time', () => {
    expect(stintFacts(running, { done: 1, total: 2 })).toMatchObject({ tone: 'running', focusedLabel: undefined, tasksLabel: '1/2' })
  })
})

describe('a Stint accessible name (spec 0011 AC-6)', () => {
  it('reads a finished Stint in order', () => {
    expect(itemAccessibleName(finished, 'Research', stintFacts(finished, { done: 1, total: 3 }))).toBe(
      'Stint, Write the research brief, 09:00 to 09:50, 47m focused, 1 of 3 tasks done, Research',
    )
  })

  it('reads a planned block with nothing to report', () => {
    const planned = { ...block, endMin: 600, focusedMin: 0 }
    expect(itemAccessibleName(planned, undefined, stintFacts(planned, undefined))).toBe('Stint, untitled, 09:00 to 10:00')
  })

  it('reads the live Stint with its state, and without the focused time when there is none', () => {
    const facts = stintFacts(running, { done: 1, total: 2 }, { focusedMin: 22, plannedMin: 50 })
    expect(itemAccessibleName(running, undefined, facts)).toBe(
      'Stint, untitled, from 10:05, running, 22m of 50m focused, 1 of 2 tasks done',
    )
    expect(itemAccessibleName(paused, undefined, stintFacts(paused, { done: 1, total: 2 }))).toBe(
      'Stint, untitled, from 10:05, paused, 1 of 2 tasks done',
    )
  })
})
