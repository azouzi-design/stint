import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import {
  loadFixture,
  useItemsInRange,
  type Item,
  type Project,
  type ProjectColorKey,
  type RepeatKind,
  type RoutineRule,
} from '@/data'
import { rem } from '@/lib/time-grid'
import { COLUMN_ENTRY, DayColumn } from './DayColumn'

const DAY = '2026-12-16'
const NOW = new Date(2026, 11, 16, 10, 30)

const COLORS: readonly ProjectColorKey[] = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink']
const PROJECTS: readonly Project[] = COLORS.map((color) => ({ id: color, name: color, colorKey: color, deleted: false }))
const BY_ID: ReadonlyMap<string, Project> = new Map(PROJECTS.map((project) => [project.id, project]))

const base = (id: string, startMin: number, projectId: string | null = null) => ({
  id,
  order: startMin,
  projectId,
  placement: { kind: 'day', date: DAY } as const,
  startMin,
})

const task = (id: string, startMin: number, text: string, done = false, projectId: string | null = null): Item => ({
  ...base(id, startMin, projectId),
  type: 'task',
  text,
  done,
})

const routine = (id: string, repeat: RepeatKind, startMin: number, done = false, remind = false): Item => ({
  ...base(id, startMin),
  id: `${id}:${DAY}`,
  type: 'routine',
  text: `${repeat} stretch`,
  done,
  repeat,
  remind,
  ruleId: id,
  ruleDate: DAY,
})

const process = (id: string, progress: number, startMin: number, remind = false): Item => ({
  ...base(id, startMin),
  type: 'process',
  text: 'Move flat',
  progress,
  doneOn: progress === 100 ? DAY : null,
  pauses: [],
  rank: null,
  remind,
})

const reminder = (id: string, startMin: number, text: string): Item => ({ ...base(id, startMin), type: 'reminder', text })

/** One day column on the store, so checking a row off redraws it. */
function Column({ width }: { readonly width: number }) {
  const items = useItemsInRange(DAY, DAY).get(DAY) ?? []
  return (
    <div style={{ width: rem(width) }}>
      <DayColumn
        date={DAY}
        items={items}
        projects={BY_ID}
        liveId={null}
        liveEndMin={0}
        liveFocusedMin={undefined}
        livePlannedMin={null}
        stintCounts={{}}
        selectedId={null}
        entryId={COLUMN_ENTRY}
        maxLevel={3}
        onSelect={() => {}}
        onEmptyClick={() => {}}
      />
    </div>
  )
}

const meta = {
  title: 'Week grid/Rows',
  component: Column,
  args: { width: 220 },
} satisfies Meta<typeof Column>

export default meta
type Story = StoryObj<typeof meta>

/** The rule behind each routine copy: a copy only shows through its rule. */
const ruleOf = (item: Item): readonly RoutineRule[] =>
  item.type === 'routine'
    ? [
        {
          id: item.ruleId,
          text: item.text,
          repeat: item.repeat,
          projectId: item.projectId,
          startDate: DAY,
          endDate: null,
          startMin: item.startMin,
          skip: [],
          remind: item.remind,
          anchorDate: null,
        },
      ]
    : []

/** Loads these items alone. Times stay in the first hours so every row is near the top of the column. */
const withItems = (...items: readonly Item[]) => () =>
  loadFixture({ projects: PROJECTS, items, rules: items.flatMap(ruleOf), clock: null, emptyDays: [] }, NOW)

export const TaskOpen: Story = {
  beforeEach: withItems(task('t', 0, 'Buy milk')),
  play: async ({ canvas, userEvent }) => {
    const row = canvas.getByRole('button', { name: 'Task, Buy milk, 00:00' })
    const box = canvas.getByRole('checkbox', { name: 'Done: Buy milk' })
    await expect(box).toHaveAttribute('tabindex', '-1')
    await userEvent.click(box)
    await expect(box).toHaveAttribute('aria-checked', 'true')
    await expect(row).toHaveAccessibleName('Task, Buy milk, 00:00, done')
    await expect(canvas.getByText('Buy milk')).toHaveStyle({ textDecorationLine: 'line-through' })
    await expect(row).not.toHaveFocus()
    await expect(box).not.toHaveFocus()
  },
}

export const TaskDone: Story = {
  beforeEach: withItems(task('t', 0, 'Buy milk', true)),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true')
  },
}

export const TaskBlank: Story = {
  beforeEach: withItems(task('t', 0, '  ')),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Done: untitled' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Task, untitled, 00:00' })).toBeVisible()
  },
}

export const RoutineDaily: Story = {
  beforeEach: withItems(routine('r', 'daily', 0)),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('D')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Routine, daily stretch, 00:00, daily' })).toBeVisible()
  },
}

export const RoutineWeeklyWithBell: Story = {
  beforeEach: withItems(routine('r', 'weekly', 0, false, true)),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('W')).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Routine, weekly stretch, 00:00, weekly, reminder on' }),
    ).toBeVisible()
  },
}

export const RoutineMonthlyDone: Story = {
  beforeEach: withItems(routine('r', 'monthly', 0, true)),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('M')).toBeVisible()
    await expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true')
  },
}

export const ProcessOpen: Story = {
  beforeEach: withItems(process('p', 12, 0)),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('12%')).toBeVisible()
    await expect(canvas.queryByRole('checkbox')).toBeNull()
  },
}

export const ProcessDone: Story = {
  beforeEach: withItems(process('p', 100, 0)),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Process, Move flat, 00:00, 100%, done' })).toBeVisible()
    await expect(canvas.getByText('Move flat')).toHaveStyle({ textDecorationLine: 'line-through' })
  },
}

export const ProcessWithBell: Story = {
  beforeEach: withItems(process('p', 62, 0, true)),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Process, Move flat, 00:00, 62%, reminder on' })).toBeVisible()
  },
}

export const Reminder: Story = {
  beforeEach: withItems(reminder('m', 30, 'Call the bank')),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Reminder, Call the bank, 00:30' })).toBeVisible()
    await expect(canvas.getByText('00:30')).toBeVisible()
  },
}

export const ReminderBlank: Story = {
  beforeEach: withItems(reminder('m', 30, '  ')),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Reminder, 00:30' })).toBeVisible()
    await expect(canvas.getByText('Reminder')).toBeVisible()
  },
}

export const NarrowRow: Story = {
  args: { width: 100 },
  beforeEach: withItems(routine('r', 'daily', 0, false, true), reminder('m', 30, 'Call the bank')),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('D')).not.toBeVisible()
    await expect(canvas.getByText('00:30')).not.toBeVisible()
  },
}

/** Every tint, each with a done row, so the a11y check reads the quiet text on each fill. */
export const EveryProjectTint: Story = {
  beforeEach: withItems(
    ...COLORS.map((color, index) => task(color, index * 30, `${color} task`, true, color)),
    { ...(reminder('blank', 270, '') as Item), projectId: 'red' } as Item,
    { ...(reminder('timed', 300, 'Call') as Item), projectId: 'pink' } as Item,
  ),
}
