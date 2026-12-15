import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import App from '@/app/App'
import { bootShell, DESKTOP, setViewport, storyHistory } from '@/app/shell/story-helpers'

// The panel lives in the real shell, so `C`, `W`, `M`, `T`, focus return and the URL all run for real.
// Today is Wed 16 Dec 2026 in every story (the busy fixture).
const meta = {
  title: 'Features/Date range',
  component: App,
  parameters: { layout: 'fullscreen' },
  loaders: [bootShell()],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

// The date range button is the one bound to `C`.
const rangeButton = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole('button').find((button: HTMLElement) => button.getAttribute('aria-keyshortcuts') === 'C') as HTMLElement
const panel = () => screen.findByRole('dialog', { name: 'Date range' })
// Queries stay inside the panel: the month view's own grid has the same name.
const inPanel = () => within(screen.getByRole('dialog', { name: 'Date range' }))
const grid = (name: string) => inPanel().getByRole('grid', { name })
const day = (name: string) => inPanel().getByRole('button', { name })
const selectedDays = () =>
  Array.from(document.querySelectorAll('[role="dialog"] [role="gridcell"][aria-selected="true"] button')).map((button) => button.getAttribute('data-day'))

type Keys = { keyboard: (text: string) => Promise<void> }

// Every story ends with the panel closed: Storybook pauses animations after a play function, so a panel left
// open would stay half closed in the page and be found by the next story.
async function close(userEvent: Keys) {
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

async function open(userEvent: Keys) {
  await userEvent.keyboard('c')
  const dialog = await panel()
  await waitFor(() => expect(dialog).toBeVisible())
  return dialog
}

/** AC-1, AC-3, AC-8: the panel as in Figma, the view's month, today marked, the shown week on the band, focus on the view's date. */
export const Open: Story = {
  play: async ({ userEvent }) => {
    const dialog = await open(userEvent)
    await expect(grid('December 2026')).toBeVisible()
    await expect(within(dialog).getAllByRole('row')).toHaveLength(7)
    const today = day('Wednesday 16 December 2026, today')
    await expect(today).toHaveAttribute('aria-current', 'date')
    await waitFor(() => expect(today).toHaveFocus())
    await expect(selectedDays()).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'])
    await expect(within(dialog).getByRole('radio', { name: /Weekly/ })).toHaveAttribute('aria-checked', 'true')
    await expect(within(dialog).getByRole('radio', { name: /Weekly/ })).toHaveAttribute('aria-keyshortcuts', 'W')
    await expect(within(dialog).getByRole('button', { name: /Today/ })).toHaveAttribute('aria-keyshortcuts', 'T')
    await expect(within(dialog).queryByRole('button', { name: 'Close' })).toBeNull()
    await close(userEvent)
  },
}

/** AC-5: a click moves the view to that day, closes the panel and focuses the button. */
export const PickADay: Story = {
  play: async ({ canvas, userEvent }) => {
    await open(userEvent)
    await userEvent.click(day('Thursday 3 December 2026'))
    await expect(rangeButton(canvas)).toHaveTextContent('30 Nov-6 Dec 2026')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(rangeButton(canvas)).toHaveFocus()
    await expect(storyHistory().read()).toBe('?date=2026-12-03')
  },
}

/** AC-4: the arrows browse months and never move the view or the URL. */
export const BrowseMonths: Story = {
  play: async ({ canvas, userEvent }) => {
    await open(userEvent)
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    await expect(grid('January 2027')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    await expect(grid('November 2026')).toBeVisible()
    // November's six weeks end on 6 Dec, so the shown week (14 to 20 Dec) is off this page.
    await expect(selectedDays()).toEqual([])
    await expect(rangeButton(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(storyHistory().read()).toBe('')
    await close(userEvent)
  },
}

/** AC-6, AC-5: keys move focus across months without moving the view; Enter picks. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    await open(userEvent)
    await waitFor(() => expect(day('Wednesday 16 December 2026, today')).toHaveFocus())
    await userEvent.keyboard('{ArrowRight}')
    await expect(day('Thursday 17 December 2026')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(day('Sunday 20 December 2026')).toHaveFocus()
    await userEvent.keyboard('{PageDown}')
    await expect(grid('January 2027')).toBeVisible()
    await expect(day('Wednesday 20 January 2027')).toHaveFocus()
    await expect(rangeButton(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(storyHistory().read()).toBe('')
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(rangeButton(canvas)).toHaveTextContent('18-24 Jan 2027')
    await expect(rangeButton(canvas)).toHaveFocus()
  },
}

/** AC-2: W, M and T act and keep the panel open; the calendar follows the view's date. */
export const SwitchAndToday: Story = {
  loaders: [bootShell('?date=2027-03-10')],
  play: async ({ canvas, userEvent }) => {
    const dialog = await open(userEvent)
    await expect(grid('March 2027')).toBeVisible()
    await userEvent.keyboard('m')
    await expect(rangeButton(canvas)).toHaveTextContent('March 2027')
    await expect(within(dialog).getByRole('radio', { name: /Monthly/ })).toHaveAttribute('aria-checked', 'true')
    await expect(selectedDays()).toHaveLength(31)
    await userEvent.keyboard('t')
    await expect(grid('December 2026')).toBeVisible()
    await expect(rangeButton(canvas)).toHaveTextContent('December 2026')
    await waitFor(() => expect(day('Wednesday 16 December 2026, today')).toHaveFocus())
    await userEvent.click(within(dialog).getByRole('radio', { name: /Weekly/ }))
    await expect(rangeButton(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(screen.getByRole('dialog', { name: 'Date range' })).toBeVisible()
    await close(userEvent)
    await expect(rangeButton(canvas)).toHaveFocus()
  },
}

/** AC-2: Today brings the calendar back to today's month, even when the view is already on today. */
export const TodayAfterBrowsing: Story = {
  play: async ({ userEvent }) => {
    const dialog = await open(userEvent)
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    await expect(grid('January 2027')).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: /Today/ }))
    await expect(grid('December 2026')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    await userEvent.keyboard('t')
    await expect(grid('December 2026')).toBeVisible()
    await close(userEvent)
  },
}

/** AC-4, AC-8: the arrow that reaches the last month disables itself, and focus moves into the calendar, not the page. */
export const ArrowAtTheEdge: Story = {
  loaders: [bootShell('?date=2100-11-15')],
  play: async ({ userEvent }) => {
    const dialog = await open(userEvent)
    const next = screen.getByRole('button', { name: 'Next month' })
    next.focus()
    await userEvent.keyboard('{Enter}')
    await expect(grid('December 2100')).toBeVisible()
    await expect(next).toBeDisabled()
    await expect(dialog.contains(document.activeElement)).toBe(true)
    await expect(document.activeElement).not.toBe(document.body)
    await close(userEvent)
  },
}

/** AC-4, AC-6: the last supported month has no next arrow and keys stop at its end. */
export const SupportedEdge: Story = {
  loaders: [bootShell('?date=2100-12-31')],
  play: async ({ userEvent }) => {
    await open(userEvent)
    await expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
    await waitFor(() => expect(day('Friday 31 December 2100')).toHaveFocus())
    await userEvent.keyboard('{ArrowRight}')
    await expect(day('Friday 31 December 2100')).toHaveFocus()
    await expect(grid('December 2100')).toBeVisible()
    // The greyed days of January 2101 are past the edge, so they can't be picked.
    await expect(day('Saturday 1 January 2101')).toBeDisabled()
    await close(userEvent)
  },
}
