import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { NowProvider } from '@/app'
import { addStintTask, loadFixture } from '@/data'
import {
  almostUpStint,
  firstMinuteStint,
  noStint,
  noTimecapStint,
  pausedStint,
  runningStint,
  timeUpStint,
  type Scenario,
} from '@/data/fixtures/scenarios'
import { fixtureLoader, STORY_NOW } from '@/data/story-fixture'
import { StintBar } from './StintBar'

/** The bar at one of its two widths, on a fixed clock: Wed 16 Dec 2026 at 10:30. */
function Framed({ width = 440 }: { readonly width?: number }) {
  return (
    <NowProvider now={STORY_NOW}>
      <div style={{ width: `${width / 14}rem` }}>
        <StintBar />
      </div>
    </NowProvider>
  )
}

const meta = {
  title: 'Features/Stint bar',
  component: Framed,
  args: { width: 440 },
} satisfies Meta<typeof Framed>

export default meta
type Story = StoryObj<typeof meta>
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas']

const narrow = (story: Story): Story => ({ ...story, args: { width: 240 } })

const field = (canvas: Canvas) => canvas.getByRole('textbox', { name: 'Start a Stint' })
const timer = (canvas: Canvas) => canvas.getByRole('timer')

/** Every button and chip sits inside the bar, and the bar never grows past its slot. */
async function fits(root: HTMLElement) {
  const bar = root.querySelector<HTMLElement>('[data-stint-bar] > :first-child') as HTMLElement
  const edge = bar.getBoundingClientRect().right
  for (const part of bar.querySelectorAll('button, kbd')) {
    await expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(edge)
  }
  await expect(bar.getBoundingClientRect().height).toBeLessThanOrEqual((40 / 14) * 16 + 1)
}

/** AC-1: the empty field with its `K` chip. */
export const Empty: Story = {
  loaders: [fixtureLoader(noStint)],
  play: async ({ canvas, canvasElement }) => {
    await expect(field(canvas)).toHaveAttribute('aria-keyshortcuts', 'K')
    await expect(field(canvas)).toHaveAttribute('maxlength', '100')
    await expect(canvas.getByText('K')).toBeVisible()
    await fits(canvasElement)
  },
}

/** AC-2: with focus and no text the chip says what `Enter` would start. */
export const EmptyFocused: Story = {
  loaders: [fixtureLoader(noStint)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(field(canvas))
    await expect(canvas.getByText('No timecap')).toBeVisible()
  },
}

/** AC-2, AC-3, AC-5: the preview follows the text, and `Escape` clears it. */
export const TypingValid: Story = {
  loaders: [fixtureLoader(noStint)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(field(canvas), '1.5h Pitch deck')
    await expect(canvas.getByText('1.5h')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect(field(canvas)).toHaveValue('')
    await expect(field(canvas)).not.toHaveFocus()
    await userEvent.type(field(canvas), '1h45m')
    await expect(canvas.getByText('1h45m')).toBeVisible()
  },
}

/** AC-2, AC-4: a length out of range is marked and `Enter` starts nothing. */
export const TypingInvalid: Story = {
  loaders: [fixtureLoader(noStint)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(field(canvas), '601{Enter}')
    await expect(canvas.getByText('1m to 10h')).toBeVisible()
    await expect(field(canvas)).toHaveAttribute('aria-invalid', 'true')
    await expect(field(canvas)).toHaveValue('601')
    await expect(canvas.queryByRole('timer')).toBeNull()
  },
}

/** AC-6, AC-7, AC-19: 25 minutes left of 50. */
export const Running: Story = {
  loaders: [fixtureLoader(runningStint)],
  play: async ({ canvas, canvasElement }) => {
    await expect(timer(canvas)).toHaveTextContent('25:00')
    await expect(timer(canvas)).toHaveAccessibleName('25 minutes left')
    await expect(canvas.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Stop' })).toBeVisible()
    // The bar shows the time only, never the Stint's name (AC-6), and each button names its keys (AC-19).
    await expect(canvas.queryByText('Draft the onboarding copy')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-keyshortcuts', expect.stringMatching(/^(Meta|Control)\+P$/))
    await expect(canvas.getByRole('button', { name: 'Stop' })).toHaveAttribute('aria-keyshortcuts', expect.stringMatching(/^(Meta|Control)\+Escape$/))
    await fits(canvasElement)
  },
}

/** AC-7: no timecap counts up. */
export const RunningNoTimecap: Story = {
  loaders: [fixtureLoader(noTimecapStint)],
  play: async ({ canvas }) => {
    await expect(timer(canvas)).toHaveAccessibleName('25 minutes focused')
  },
}

const longStint: Scenario = (now) => {
  const base = runningStint(now)
  return { ...base, clock: base.clock === null ? null : { ...base.clock, plannedMin: 150 } }
}

/** AC-7, AC-20: hours show from one hour. */
export const RunningOverAnHour: Story = {
  loaders: [fixtureLoader(longStint)],
  play: async ({ canvas, canvasElement }) => {
    await expect(timer(canvas)).toHaveTextContent('2:05:00')
    await fits(canvasElement)
  },
}

/** AC-10: in the first minute, with nothing typed, stop is Discard and the Stint is thrown away. */
export const FirstMinuteDiscard: Story = {
  loaders: [fixtureLoader(firstMinuteStint)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }))
    await expect(field(canvas)).toHaveFocus()
    await expect(canvas.getByRole('status')).toHaveTextContent('Stint discarded')
  },
}

/** AC-10: a task makes it worth keeping, so the button stays Stop. */
export const FirstMinuteWithTasks: Story = {
  loaders: [
    () => {
      loadFixture(firstMinuteStint(STORY_NOW), STORY_NOW)
      addStintTask('stint-running', 'Keep me')
    },
  ],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('button', { name: 'Stop' })).toBeVisible()
    await fits(canvasElement)
  },
}

/** AC-8: gray, holding still, with play in place of pause. */
export const Paused: Story = {
  loaders: [fixtureLoader(pausedStint)],
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(timer(canvas)).toHaveTextContent('28:00')
    await expect(canvas.getByText('(paused)')).toBeInTheDocument()
    await fits(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Resume' }))
    await expect(canvas.getByRole('button', { name: 'Pause' })).toHaveFocus()
    await expect(canvas.getByRole('status')).toHaveTextContent('Stint resumed')
  },
}

const DIALOG = { name: 'Time’s up' } as const
const screenGone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

/** AC-13, AC-15: `Escape` hides the screen and leaves the amber bar with focus on Extend. */
export const TimeUp: Story = {
  loaders: [fixtureLoader(timeUpStint)],
  play: async ({ canvas, canvasElement, userEvent }) => {
    await screen.findByRole('dialog', DIALOG)
    await userEvent.keyboard('{Escape}')
    await screenGone()
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Extend' })).toHaveFocus())
    await expect(canvas.getByRole('button', { name: 'Done' })).toBeVisible()
    await fits(canvasElement)
  },
}

export const EmptyNarrow = narrow(Empty)
export const EmptyFocusedNarrow = narrow(EmptyFocused)
export const TypingValidNarrow = narrow(TypingValid)
export const TypingInvalidNarrow = narrow(TypingInvalid)
export const RunningNarrow = narrow(Running)
export const RunningNoTimecapNarrow = narrow(RunningNoTimecap)
export const RunningOverAnHourNarrow = narrow(RunningOverAnHour)
export const FirstMinuteDiscardNarrow = narrow(FirstMinuteDiscard)
export const FirstMinuteWithTasksNarrow = narrow(FirstMinuteWithTasks)
export const PausedNarrow = narrow(Paused)
export const TimeUpNarrow = narrow(TimeUp)

/** AC-14: the screen with the Stint's name, the extend field focused. */
export const ScreenNamed: Story = {
  name: 'Time’s up screen, named',
  loaders: [fixtureLoader(timeUpStint)],
  play: async () => {
    const dialog = within(await screen.findByRole('dialog', DIALOG))
    await expect(dialog.getByText('Draft the onboarding copy')).toBeVisible()
    await expect(dialog.getByText('50m focused')).toBeVisible()
    await waitFor(() => expect(dialog.getByRole('textbox', { name: 'Add more time' })).toHaveFocus())
  },
}

const untitled: Scenario = (now) => {
  const base = timeUpStint(now)
  return {
    ...base,
    items: base.items.map((item) => (item.id === 'stint-running' && item.type === 'stint' ? { ...item, title: null } : item)),
  }
}

/** AC-14: with no name the line is left out. */
export const ScreenUntitled: Story = {
  name: 'Time’s up screen, untitled',
  loaders: [fixtureLoader(untitled)],
  play: async () => {
    const dialog = within(await screen.findByRole('dialog', DIALOG))
    await expect(dialog.queryByText('Draft the onboarding copy')).toBeNull()
  },
}

/** AC-15: a length out of range stays on the screen with a message. */
export const ScreenInvalidExtend: Story = {
  name: 'Time’s up screen, invalid extend',
  loaders: [fixtureLoader(timeUpStint)],
  play: async ({ userEvent }) => {
    const dialog = within(await screen.findByRole('dialog', DIALOG))
    const extend = dialog.getByRole('textbox', { name: 'Add more time' })
    await waitFor(() => expect(extend).toHaveFocus())
    await userEvent.type(extend, '601{Enter}')
    await expect(dialog.getByText('1m to 10h')).toBeVisible()
    await expect(extend).toHaveAttribute('aria-invalid', 'true')
  },
}

/** AC-12: the bar is still counting 10 seconds before the end. */
export const AboutToRunOut: Story = {
  loaders: [fixtureLoader(almostUpStint)],
  play: async ({ canvas }) => {
    await expect(timer(canvas)).toHaveTextContent('0:10')
  },
}
