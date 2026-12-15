import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { CalendarStoryFrame } from '@/app/shell/CalendarStoryFrame'
import { bootScenario, setViewport, DESKTOP } from '@/app/shell/story-helpers'
import { createItem } from '@/data'
import { busyDay, emptyWeek, noProjects, overlapDay, pausedStint, runningStint } from '@/data/fixtures/scenarios'
import { WeekGrid } from './WeekGrid'

const meta = {
  title: 'Features/Week grid',
  component: WeekGrid,
  parameters: { layout: 'fullscreen' },
  loaders: [bootScenario(runningStint)],
  args: { onOpenItem: fn(), onEmptyClick: fn() },
  decorators: [
    (Story) => (
      <CalendarStoryFrame>
        <Story />
      </CalendarStoryFrame>
    ),
  ],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof WeekGrid>

export default meta
type Story = StoryObj<typeof meta>

const columns = () => Array.from(document.querySelectorAll<HTMLElement>('[data-column]'))

const tabStops = () =>
  columns()
    .flatMap((group) => [group, ...Array.from(group.querySelectorAll<HTMLElement>('button'))])
    .filter((element) => element.getAttribute('tabindex') === '0')

/** No item sits over another item's title line (the top 20 px of a block, the whole of a row or note). */
function coveredTitles(): readonly string[] {
  return columns().flatMap((group) => {
    const boxes = Array.from(group.querySelectorAll<HTMLElement>('li')).map((li) => ({
      name: li.querySelector('button')?.getAttribute('aria-label') ?? '',
      rect: li.getBoundingClientRect(),
      z: Number(li.style.zIndex),
    }))
    return boxes.flatMap((upper) =>
      boxes
        .filter((lower) => lower.z < upper.z)
        .filter((lower) => {
          const isBlock = /^(Event|Stint),/.test(lower.name)
          const solid = isBlock ? Math.min(20, lower.rect.height) : lower.rect.height
          const sideways = upper.rect.left < lower.rect.right && upper.rect.right > lower.rect.left
          return sideways && upper.rect.top < lower.rect.top + solid && upper.rect.bottom > lower.rect.top
        })
        .map((lower) => `${upper.name} covers ${lower.name}`),
    )
  })
}

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Week of 14-20 Dec 2026' })).toBeVisible()
    await expect(canvas.getAllByRole('group')).toHaveLength(7)
    await expect(canvas.getByText('Wed 16')).toBeVisible()
    await expect(canvas.getByText('Mon 14')).toBeVisible()
    await expect(tabStops()).toHaveLength(1)
    await expect(canvas.getByRole('button', { name: /^Event, Kickoff call/ })).toBeVisible()
  },
}

export const FrameMatchesFigma: Story = {
  play: async ({ canvas }) => {
    if (!(await setViewport(1440, 880))) return
    const region = canvas.getByRole('region')
    const scroller = region.firstElementChild as HTMLElement
    const column = canvas.getAllByRole('group')[0].getBoundingClientRect()
    await expect(Math.round(column.left - scroller.getBoundingClientRect().left)).toBe(60)
    await expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth)
    await expect(Math.round(scroller.scrollHeight - 16 - 48)).toBe(24 * 88)
    // 12:00 line is a third of the visible hours below the header: scrollTop = 8 + 12h - (client - 48) / 3.
    const expected = Math.min(
      scroller.scrollHeight - scroller.clientHeight,
      8 + 10.5 * 88 - (scroller.clientHeight - 48) / 3,
    )
    await expect(Math.abs(scroller.scrollTop - expected)).toBeLessThan(2)
  },
}

export const EmptyWeek: Story = {
  loaders: [bootScenario(emptyWeek)],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Monday 14 December, no items' })).toBeVisible()
    await expect(canvas.queryAllByRole('button')).toHaveLength(0)
    await expect(tabStops()).toHaveLength(1)
  },
}

export const BusyDay: Story = {
  loaders: [bootScenario(busyDay)],
  play: async ({ canvas }) => {
    await expect(coveredTitles()).toEqual([])
    await expect(canvas.getAllByRole('button', { name: 'Note, Retro notes, 18:00, Product' })[0]).toBeVisible()
  },
}

export const OverlapDay: Story = {
  loaders: [bootScenario(overlapDay)],
  play: async ({ canvas }) => {
    await expect(coveredTitles()).toEqual([])
    const workshop = canvas.getAllByRole('button', { name: /^Event, Workshop/ })[0].closest('li') as HTMLElement
    const interview = canvas.getAllByRole('button', { name: /^Event, Interview/ })[0].closest('li') as HTMLElement
    await expect(interview.getBoundingClientRect().left).toBeGreaterThan(workshop.getBoundingClientRect().left)
    await expect(Number(interview.style.zIndex)).toBeGreaterThan(Number(workshop.style.zIndex))
  },
}

export const RunningStint: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Stint, .*from 10:05, running/ })).toBeVisible()
  },
}

export const PausedStint: Story = {
  loaders: [bootScenario(pausedStint)],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Stint, .*from 10:05, paused/ })).toBeVisible()
  },
}

export const NoProjects: Story = {
  loaders: [bootScenario(noProjects)],
  play: async ({ canvas }) => {
    const kickoff = canvas.getAllByRole('button', { name: 'Event, Kickoff call, 08:30 to 09:00' })[0]
    await expect(kickoff).toHaveClass('bg-muted')
    await expect(canvas.queryByRole('button', { name: /, (Product|Research|Writing|Home)$/ })).toBeNull()
  },
}

export const OtherWeek: Story = {
  loaders: [bootScenario(runningStint, '?date=2027-01-12')],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Week of 11-17 Jan 2027' })).toBeVisible()
    await expect(canvas.queryByText('12:48')).toBeNull()
  },
}

export const NarrowWithPlanOpen: Story = {
  loaders: [bootScenario(busyDay, '?panel=plan')],
  play: async ({ canvas }) => {
    if (!(await setViewport(768, 880))) return
    const scroller = canvas.getByRole('region').firstElementChild as HTMLElement
    await waitFor(() => expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth))
  },
}

export const KeyboardWalk: Story = {
  loaders: [bootScenario(busyDay)],
  play: async ({ userEvent }) => {
    await userEvent.tab()
    const first = document.activeElement as HTMLElement
    await expect(first.tagName).toBe('BUTTON')
    await expect(tabStops()).toHaveLength(1)
    await userEvent.keyboard('{ArrowDown}')
    await expect(document.activeElement).not.toBe(first)
    await userEvent.keyboard('{Home}')
    await expect(document.activeElement).toBe(first)
    await userEvent.keyboard('{ArrowRight}')
    await expect(document.activeElement?.closest('[data-column]')?.getAttribute('data-column')).toBe('2026-12-17')
    // Alt+Left is the browser's, so the grid leaves it alone.
    const alt = new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true })
    document.activeElement?.dispatchEvent(alt)
    await expect(alt.defaultPrevented).toBe(false)
  },
}

export const WeekEdgeAndToday: Story = {
  loaders: [bootScenario(busyDay)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Event, Planning check in/ }))
    await expect(document.activeElement?.closest('[data-column]')?.getAttribute('data-column')).toBe('2026-12-14')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(await canvas.findByRole('region', { name: 'Week of 7-13 Dec 2026' })).toBeVisible()
    await waitFor(() =>
      expect(document.activeElement?.closest('[data-column]')?.getAttribute('data-column')).toBe('2026-12-13'),
    )
    await userEvent.keyboard('t')
    await expect(await canvas.findByRole('region', { name: 'Week of 14-20 Dec 2026' })).toBeVisible()
    await waitFor(() => expect(canvas.getByRole('region').contains(document.activeElement)).toBe(true))
    await userEvent.keyboard('{End}')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
  },
}

export const SelectionAndEmptyClick: Story = {
  loaders: [bootScenario(busyDay, '?panel=plan')],
  play: async ({ args, canvas, userEvent }) => {
    const item = canvas.getByRole('button', { name: /^Event, Planning check in/ })
    await userEvent.click(item)
    await expect(item).toHaveAttribute('aria-current', 'true')
    await expect(item).toHaveFocus()
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Escape}')
    await expect(item).not.toHaveAttribute('aria-current')
    await expect(canvas.getByRole('complementary', { name: 'Plan' })).toBeVisible()
    const column = canvas.getByRole('group', { name: 'Tuesday 15 December, no items' })
    const rect = column.getBoundingClientRect()
    await userEvent.pointer([
      { target: column, coords: { clientX: rect.left + 20, clientY: rect.top + 5 * 88 + 30 } },
      { keys: '[MouseLeft]', target: column, coords: { clientX: rect.left + 20, clientY: rect.top + 5 * 88 + 30 } },
    ])
    await expect(args.onEmptyClick).toHaveBeenCalled()
    const [request] = (args.onEmptyClick as ReturnType<typeof fn>).mock.calls.at(-1) ?? []
    await expect(request).toMatchObject({ date: '2026-12-15', minute: 5 * 60 + 15 })
    await expect((request as { point: { x: number } }).point.x).toBe(rect.left + 20)
  },
}

/** Spec 0009 AC-6: a new item handed in as `reveal` is selected, focused and opened once it renders. */
export const RevealsNewItem: Story = {
  loaders: [
    bootScenario(busyDay),
    () => ({ id: createItem('task', '2026-12-15', 675) }),
  ],
  render: (args, { loaded }) => <WeekGrid {...args} reveal={{ date: '2026-12-15', id: (loaded as { id: string }).id }} />,
  args: { onRevealed: fn() },
  play: async ({ args, canvas, loaded }) => {
    const item = await canvas.findByRole('button', { name: 'Task, untitled, 11:15' })
    await waitFor(() => expect(item).toHaveFocus())
    await expect(item).toHaveAttribute('aria-current', 'true')
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1)
    await expect(args.onOpenItem).toHaveBeenCalledWith('2026-12-15', (loaded as { id: string }).id, expect.any(Function))
    await expect(args.onRevealed).toHaveBeenCalledTimes(1)
  },
}
