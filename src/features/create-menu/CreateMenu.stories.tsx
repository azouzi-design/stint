import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, waitFor, within } from 'storybook/test'
import { CalendarStoryFrame } from '@/app/shell/CalendarStoryFrame'
import { bootScenario, DESKTOP, setViewport } from '@/app/shell/story-helpers'
import { emptyWeek, pausedStint, runningStint } from '@/data/fixtures/scenarios'
import { CreateMenu } from './CreateMenu'

// The menu on its own, open at a fixed point for Wednesday 16 December at 11:15, inside the real shell so the
// key listener and the scope stack run for real. The App stories (`App/Create menu`) cover the full flow.
const meta = {
  title: 'Features/Create menu',
  component: CreateMenu,
  parameters: { layout: 'fullscreen' },
  loaders: [bootScenario(emptyWeek)],
  args: {
    request: { date: '2026-12-16', minute: 675, point: { x: 600, y: 300 } },
    open: true,
    onCreated: fn(),
    onClose: fn(),
    onClosed: fn(),
  },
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
} satisfies Meta<typeof CreateMenu>

export default meta
type Story = StoryObj<typeof meta>

// The modal menu hides the rest of the page from the accessibility tree, so queries start at the body.
const menu = () => within(document.body).findByRole('menu', { name: 'Create on Wednesday 16 December at 11:15' })
const rows = () => within(document.body).getAllByRole('menuitem')

/** AC-1, AC-7: five rows in order with S, T, N, E, R, the first focused, arrows move, a letter picks. */
export const AllRows: Story = {
  play: async ({ args, userEvent }) => {
    const shown = await menu()
    await waitFor(() => expect(shown).toBeVisible())
    await expect(rows().map((row) => row.textContent)).toEqual(['create StintS', 'create TaskT', 'create NoteN', 'create EventE', 'create ReminderR'])
    await expect(rows().map((row) => row.getAttribute('aria-keyshortcuts'))).toEqual(['S', 'T', 'N', 'E', 'R'])
    await waitFor(() => expect(rows()[0]).toHaveFocus())
    // Every label shows in full: nothing is cut off with an ellipsis.
    const clipped = rows().filter((row) => {
      const label = row.querySelector('.truncate') as HTMLElement
      return label.scrollWidth > label.clientWidth
    })
    await expect(clipped.map((row) => row.textContent)).toEqual([])
    await userEvent.keyboard('{ArrowDown}')
    await expect(rows()[1]).toHaveFocus()
    // The corner sits on the pointer.
    const rect = shown.getBoundingClientRect()
    await expect(Math.round(rect.left)).toBe(600)
    await expect(Math.round(rect.top)).toBe(300)
    await userEvent.keyboard('n')
    await expect(args.onCreated).toHaveBeenCalledTimes(1)
    await expect(args.onCreated).toHaveBeenCalledWith({ date: '2026-12-16', id: expect.any(String) })
    await expect(args.onClose).toHaveBeenCalled()
  },
}

/** AC-3: with a running Stint the Stint row is left out, and S neither picks nor opens Stats. */
export const WithRunningStint: Story = {
  loaders: [bootScenario(runningStint)],
  play: async ({ args, userEvent }) => {
    await menu()
    await expect(rows().map((row) => row.textContent)).toEqual(['create TaskT', 'create NoteN', 'create EventE', 'create ReminderR'])
    await waitFor(() => expect(rows()[0]).toHaveFocus())
    await userEvent.keyboard('s')
    await expect(args.onCreated).not.toHaveBeenCalled()
    await expect(screen.queryByRole('complementary', { name: 'Stats' })).toBeNull()
  },
}

/** AC-3: a paused Stint counts as live too. */
export const WithPausedStint: Story = {
  loaders: [bootScenario(pausedStint)],
  play: async () => {
    await menu()
    await expect(rows()).toHaveLength(4)
    await expect(within(document.body).queryByRole('menuitem', { name: /create Stint/ })).toBeNull()
  },
}
