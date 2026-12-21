import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { NowProvider } from '@/app/clock'
import { CalendarStoryFrame } from '@/app/shell/CalendarStoryFrame'
import { bootScenario, DESKTOP, setViewport } from '@/app/shell/story-helpers'
import { runningStint, type Scenario } from '@/data/fixtures/scenarios'
import { PROJECTS } from '@/data/fixtures/build-fixtures'
import { STORY_NOW } from '@/data/story-fixture'
import type { StintItem, TaskCounts } from '@/data'
import { DayColumn } from './DayColumn'
import { WeekGrid } from './WeekGrid'

// The three looks of a Stint block (spec 0011 AC-1 to AC-6). Each block story draws it plain and selected.

const PROJECT_MAP = new Map(PROJECTS.map((project) => [project.id, project]))

const BASE: StintItem = {
  type: 'stint',
  id: 'story-stint',
  order: 1,
  projectId: 'proj-research',
  placement: { kind: 'day', date: '2026-12-16' },
  title: 'Write the research brief',
  startMin: 0,
  endMin: 90,
  focusedMin: 47,
  status: 'finished',
  notes: null,
}

const RUNNING: Partial<StintItem> = { status: 'running', endMin: null, focusedMin: 0 }
const PAUSED: Partial<StintItem> = { ...RUNNING, status: 'paused' }

type BlockArgs = {
  readonly stint: Partial<StintItem>
  readonly counts?: TaskCounts
  readonly plannedMin?: number | null
}

function Blocks({ stint, counts, plannedMin = 50 }: BlockArgs) {
  const item = { ...BASE, ...stint }
  const live = item.status !== 'finished'
  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-8 p-16">
      {[null, item.id].map((selectedId) => (
        <DayColumn
          key={String(selectedId)}
          date="2026-12-16"
          items={[item]}
          projects={PROJECT_MAP}
          liveId={live ? item.id : null}
          liveEndMin={90}
          liveFocusedMin={live ? 22 : undefined}
          livePlannedMin={plannedMin}
          stintCounts={counts === undefined ? {} : { [item.id]: counts }}
          selectedId={selectedId}
          entryId={null}
          maxLevel={0}
          onSelect={() => {}}
          onEmptyClick={() => {}}
        />
      ))}
    </div>
  )
}

const meta = {
  title: 'Features/Stint block',
  component: Blocks,
  parameters: {
    layout: 'fullscreen',
    // These fills carry text, so the contrast rule that is off elsewhere runs here.
    a11y: { config: { rules: [{ id: 'color-contrast', enabled: true }] } },
  },
  args: { stint: {}, counts: { done: 1, total: 3 } },
} satisfies Meta<typeof Blocks>

export default meta
type Story = StoryObj<typeof meta>

/** The plain block and the selected one, after checking both read `name`. */
const blocks = async (canvas: ReturnType<typeof within>, name: string): Promise<readonly HTMLElement[]> => {
  const found = canvas.getAllByRole('button', { name })
  await expect(found).toHaveLength(2)
  await expect(found[1]).toHaveAttribute('aria-current', 'true')
  return found
}

const chipTexts = (block: HTMLElement) =>
  Array.from(block.lastElementChild?.children ?? [], (chip) => chip.textContent)

export const Finished: Story = {
  play: async ({ canvas }) => {
    const [block] = await blocks(
      canvas,
      'Stint, Write the research brief, 00:00 to 01:30, 47m focused, 1 of 3 tasks done, Research',
    )
    await expect(chipTexts(block)).toEqual(['47m', '1/3'])
    await expect(block).toHaveClass('bg-project-violet-tint')
    // The title line sits at the top and the chips 4 px in from the bottom left.
    const box = block.getBoundingClientRect()
    const title = within(block).getByText('Write the research brief').getBoundingClientRect()
    const chips = (block.lastElementChild as HTMLElement).getBoundingClientRect()
    await expect(title.top - box.top).toBeLessThan(6)
    await expect(Math.round(chips.left - box.left)).toBe(4)
    await expect(Math.round(box.bottom - chips.bottom)).toBe(4)
  },
}

export const FinishedNoTasks: Story = {
  args: { counts: undefined, stint: { projectId: null } },
  play: async ({ canvas }) => {
    const [block] = await blocks(canvas, 'Stint, Write the research brief, 00:00 to 01:30, 47m focused')
    await expect(chipTexts(block)).toEqual(['47m'])
    await expect(block).toHaveClass('bg-muted')
  },
}

export const PlannedZeroFocus: Story = {
  args: { counts: undefined, stint: { title: null, focusedMin: 0, projectId: null, endMin: 60 } },
  play: async ({ canvas }) => {
    const [block] = await blocks(canvas, 'Stint, untitled, 00:00 to 01:00')
    await expect(block.querySelectorAll('[data-item] span.absolute:not([data-resize])')).toHaveLength(0)
    await expect(within(block).getByText('untitled')).toBeVisible()
  },
}

export const ShortNoChips: Story = {
  args: { stint: { endMin: 30 } },
  play: async ({ canvas }) => {
    const [block] = await blocks(
      canvas,
      'Stint, Write the research brief, 00:00 to 00:30, 47m focused, 1 of 3 tasks done, Research',
    )
    await expect(within(block).queryByText('47m')).toBeNull()
  },
}

/** Every project tint, with a titled and an untitled block on each. */
export const ProjectTint: Story = {
  render: () => (
    <div className="grid w-full grid-cols-4 gap-8 p-16">
      {['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink'].map((colorKey) => (
        <div key={colorKey} className="h-200 overflow-hidden">
          <DayColumn
            date="2026-12-16"
            items={[
              { ...BASE, id: `${colorKey}-titled`, projectId: colorKey },
              { ...BASE, id: `${colorKey}-untitled`, projectId: colorKey, title: null, startMin: 100, endMin: 140 },
            ]}
            projects={
              new Map([[colorKey, { id: colorKey, name: colorKey, colorKey: colorKey as 'red', deleted: false }]])
            }
            liveId={null}
            liveEndMin={0}
            liveFocusedMin={undefined}
            livePlannedMin={null}
            stintCounts={{ [`${colorKey}-titled`]: { done: 1, total: 3 } }}
            selectedId={`${colorKey}-titled`}
            entryId={null}
            maxLevel={0}
            onSelect={() => {}}
            onEmptyClick={() => {}}
          />
        </div>
      ))}
    </div>
  ),
}

export const Running: Story = {
  args: { stint: RUNNING },
  play: async ({ canvas }) => {
    const [block, selected] = await blocks(
      canvas,
      'Stint, Write the research brief, from 00:00, running, 22m of 50m focused, 1 of 3 tasks done, Research',
    )
    await expect(block).toHaveClass('bg-inverse')
    await expect(selected).toHaveClass('inset-ring-inverse-foreground')
    await expect(chipTexts(block)).toEqual(['22m/50m', '1/3'])
  },
}

export const RunningNoTimecap: Story = {
  args: { stint: RUNNING, plannedMin: null, counts: undefined },
  play: async ({ canvas }) => {
    const [block] = await blocks(
      canvas,
      'Stint, Write the research brief, from 00:00, running, 22m focused, Research',
    )
    await expect(chipTexts(block)).toEqual(['22m'])
  },
}

export const Paused: Story = {
  args: { stint: PAUSED },
  play: async ({ canvas }) => {
    const [block] = await blocks(
      canvas,
      'Stint, Write the research brief, from 00:00, paused, 22m of 50m focused, 1 of 3 tasks done, Research',
    )
    await expect(block).toHaveClass('bg-muted')
    await expect(block).toHaveTextContent('(paused) Write the research brief')
    await expect(chipTexts(block)).toEqual(['22m/50m', '1/3'])
  },
}

/** How often each item's title has been read, which only happens while its column renders. */
const reads = new Map<string, number>()

/** The running Stint week, every titled item counting its title reads. */
const countingTitleReads: Scenario = (now) => {
  reads.clear()
  const fixture = runningStint(now)
  return {
    ...fixture,
    items: fixture.items.map((item) => {
      if (!('title' in item)) return item
      const { title } = item
      return Object.defineProperty({ ...item }, 'title', {
        enumerable: true,
        get: () => {
          reads.set(item.id, (reads.get(item.id) ?? 0) + 1)
          return title
        },
      })
    }),
  }
}

function Ticking() {
  // A quarter hour on: the live Stint is 40 minutes long, tall enough for its chips.
  const [now, setNow] = useState(() => new Date(STORY_NOW.getTime() + 15 * 60_000))
  return (
    <CalendarStoryFrame>
      <NowProvider now={now}>
        <button type="button" className="sr-only" onClick={() => setNow(new Date(now.getTime() + 60_000))}>
          Next minute
        </button>
        <WeekGrid />
      </NowProvider>
    </CalendarStoryFrame>
  )
}

/** AC-2 and spec 0006 AC-13: a minute moves the live chip and renders the live column only. */
export const LiveTick: Story = {
  loaders: [bootScenario(countingTitleReads)],
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
  render: () => <Ticking />,
  play: async ({ canvas, userEvent }) => {
    const live = () => canvas.getByRole('button', { name: /^Stint, Draft the onboarding copy/ })
    await expect(live()).toHaveTextContent('40m/50m')
    const columnOf = (id: string) => document.querySelector(`[data-item="${id}"]`)?.closest('[data-column]')
    const liveColumn = live().closest('[data-column]')
    const before = new Map(reads)
    await userEvent.click(canvas.getByRole('button', { name: 'Next minute' }))
    await expect(live()).toHaveTextContent('41m/50m')
    const rendered = [...reads].filter(([id, count]) => count !== before.get(id)).map(([id]) => columnOf(id))
    await expect(rendered.length).toBeGreaterThan(0)
    await expect(rendered.filter((column) => column !== liveColumn)).toEqual([])
  },
}
