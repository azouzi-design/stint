import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, screen, waitFor, within } from 'storybook/test'
import { useDataStore } from '@/data/data-store'
import { useSessionStore } from '@/data/session-store'
import { almostUpStint, firstMinuteStint, noStint, runningStint, timeUpStint } from '@/data/fixtures/scenarios'
import type { StintItem } from '@/data'
import { FakeClockFrame } from './shell/FakeClockFrame'
import { bootScenario, DESKTOP, setViewport } from './shell/story-helpers'
import { IS_APPLE } from './shortcuts/platform'

// The Stint bar in the real app (spec 0013), on a clock the story moves. Today is Wed 16 Dec 2026 at 10:30.
const meta = {
  title: 'App/Stint bar',
  component: FakeClockFrame,
  parameters: { layout: 'fullscreen' },
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof FakeClockFrame>

export default meta
type Story = StoryObj<typeof meta>
type User = Parameters<NonNullable<Story['play']>>[0]['userEvent']

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }

const MOD = IS_APPLE ? 'Meta' : 'Control'
const pauseKeys = `{${MOD}>}p{/${MOD}}`
const stopKeys = `{${MOD}>}{Escape}{/${MOD}}`

const field = () => screen.getByRole('textbox', { name: 'Start a Stint' })
const button = (name: string) => screen.getByRole('button', { name })
const timer = () => screen.getByRole('timer')
const advance = (name: 'Advance 1 second' | 'Advance 1 minute' | "Advance to time's up", times = 1) => {
  for (let count = 0; count < times; count += 1) fireEvent.click(button(name))
}
const stints = () => useDataStore.getState().items.filter((item): item is StintItem => item.type === 'stint')
const newest = () => stints()[stints().length - 1]
/** Sends the pause keys and says whether the app kept the browser from acting on them (printing). */
const printBlocked = () =>
  !document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'p', metaKey: IS_APPLE, ctrlKey: !IS_APPLE, bubbles: true, cancelable: true }),
  )
const liveStint = () => stints().find((item) => item.id === useSessionStore.getState().clock?.stintId)
const block = (id: string) => document.querySelector<HTMLElement>(`[data-item="${id}"]`)
const dialogCount = (count: number) =>
  waitFor(() => expect(document.querySelectorAll('[role="dialog"]').length).toBe(count), LOADING)
const said = (text: string) => waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(text))
const timeUpScreen = () => screen.findByRole('dialog', { name: 'Time’s up' }, LOADING)
const extendField = () => within(screen.getByRole('dialog', { name: 'Time’s up' })).getByRole('textbox')

async function openPopup(userEvent: User, id: string) {
  block(id)?.focus()
  await userEvent.keyboard('{Enter}')
  await dialogCount(1)
  await screen.findByRole('textbox', { name: 'Notes' }, LOADING)
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus())
}

/** AC-2, AC-4, AC-7 to AC-9, AC-19: start from the keyboard, pause and resume, stop. */
export const StartPauseStop: Story = {
  loaders: [bootScenario(noStint)],
  play: async ({ userEvent }) => {
    // With no live Stint the pause keys stay the browser's own.
    await expect(printBlocked()).toBe(false)
    await userEvent.keyboard('k')
    await expect(field()).toHaveFocus()
    await userEvent.keyboard('25 Write brief{Enter}')
    const id = newest().id
    await expect(newest()).toMatchObject({ title: 'Write brief', startMin: 630, status: 'running' })
    await expect(block(id)).not.toBeNull()
    await expect(timer()).toHaveTextContent('25:00')
    await expect(button('Pause')).toHaveFocus()
    await said('Stint started')
    advance('Advance 1 second')
    await expect(timer()).toHaveTextContent('24:59')
    await userEvent.keyboard(pauseKeys)
    await expect(newest().status).toBe('paused')
    await said('Stint paused')
    advance('Advance 1 minute', 2)
    await expect(timer()).toHaveTextContent('24:59')
    await userEvent.keyboard(pauseKeys)
    await said('Stint resumed')
    advance('Advance 1 minute', 10)
    await userEvent.keyboard(stopKeys)
    await expect(newest()).toMatchObject({ id, status: 'finished', focusedMin: 10, endMin: 642 })
    await expect(field()).toHaveFocus()
    await said('Stint saved, 10 minutes focused')
  },
}

/** AC-12 to AC-17: time runs out, add 20 minutes, run out again and press `Enter` to finish. */
export const TimeUpExtendDone: Story = {
  loaders: [bootScenario(almostUpStint)],
  play: async ({ userEvent }) => {
    await expect(timer()).toHaveTextContent('0:10')
    advance('Advance 1 second', 10)
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    await expect(block('stint-running')).toHaveTextContent('50m/50m')
    await userEvent.keyboard('20{Enter}')
    await dialogCount(0)
    await expect(timer()).toHaveTextContent('20:00')
    await waitFor(() => expect(button('Pause')).toHaveFocus())
    await said('20 minutes added')
    advance("Advance to time's up")
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await dialogCount(0)
    await expect(stints().find((item) => item.id === 'stint-running')).toMatchObject({ status: 'finished', focusedMin: 70, endMin: 650 })
    await waitFor(() => expect(field()).toHaveFocus())
    await said('Stint saved, 1 hour 10 minutes focused')
  },
}

/** AC-11, AC-15: hide the screen, open it again with `K`, and finish with the stop keys. */
export const HideReopenDone: Story = {
  loaders: [bootScenario(timeUpStint)],
  play: async ({ userEvent }) => {
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await dialogCount(0)
    await waitFor(() => expect(button('Extend')).toHaveFocus())
    await userEvent.keyboard(pauseKeys)
    await expect(liveStint()?.status).toBe('running')
    // Still swallowed in time's up, so nothing prints.
    await expect(printBlocked()).toBe(true)
    await userEvent.keyboard('k')
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    await userEvent.keyboard(stopKeys)
    await dialogCount(0)
    await expect(useSessionStore.getState().clock).toBeNull()
    await waitFor(() => expect(field()).toHaveFocus())
  },
}

/** AC-10, AC-18: stopping in the first minute removes the Stint and closes its popup. */
export const DiscardWithPopupOpen: Story = {
  loaders: [bootScenario(firstMinuteStint)],
  play: async ({ userEvent }) => {
    await openPopup(userEvent, 'stint-running')
    await userEvent.keyboard(stopKeys)
    await dialogCount(0)
    await expect(stints().some((item) => item.id === 'stint-running')).toBe(false)
    await expect(field()).toBeInTheDocument()
    await said('Stint discarded')
  },
}

/** AC-8, AC-9, AC-18: the shortcuts work while typing in the popup, which stays and follows. */
export const ShortcutsWhileTyping: Story = {
  loaders: [bootScenario(runningStint)],
  play: async ({ userEvent }) => {
    await openPopup(userEvent, 'stint-running')
    await userEvent.keyboard(pauseKeys)
    await expect(liveStint()?.status).toBe('paused')
    await dialogCount(1)
    await userEvent.keyboard(pauseKeys)
    await expect(liveStint()?.status).toBe('running')
    await userEvent.keyboard(stopKeys)
    await expect(useSessionStore.getState().clock).toBeNull()
    await dialogCount(1)
    await expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus()
    // The popup is now the finished one, with the span from start to stop.
    await expect(screen.getByRole('dialog')).toHaveTextContent(/10:05\D{1,3}10:30/)
  },
}

/** AC-5, AC-11: `K` focuses the live bar, and `Escape` in the empty field leaves an open panel alone. */
export const StartKeyAndEscape: Story = {
  loaders: [bootScenario(runningStint)],
  play: async ({ userEvent }) => {
    const before = stints().length
    await userEvent.keyboard('k')
    await expect(button('Pause')).toHaveFocus()
    await expect(stints().length).toBe(before)
    await userEvent.keyboard(stopKeys)
    await userEvent.click(button('Plan'))
    await userEvent.keyboard('k')
    await expect(field()).toHaveFocus()
    await userEvent.keyboard('3 emails{Escape}')
    await expect(field()).toHaveValue('')
    await expect(button('Plan')).toHaveFocus()
    await expect(button('Plan')).toHaveAttribute('aria-pressed', 'true')
    await expect(useSessionStore.getState().clock).toBeNull()
  },
}

/** AC-14, AC-17: the screen keeps the app keys and clicks outside to itself, and its button finishes the Stint. */
export const TimeUpScreenHolds: Story = {
  loaders: [bootScenario(timeUpStint)],
  play: async ({ userEvent }) => {
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    // Focus off the field, so the keys are not just typed into it.
    within(screen.getByRole('dialog', { name: 'Time’s up' })).getByRole('button', { name: /^Done/ }).focus()
    await userEvent.keyboard('mck')
    await dialogCount(1)
    await expect(document.querySelector('[data-day]')).toBeNull()
    fireEvent.pointerDown(document.querySelector('[data-modal-screen].inset-0') as Element)
    await dialogCount(1)
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Time’s up' })).getByRole('button', { name: /^Done/ }))
    await dialogCount(0)
    await expect(stints().find((item) => item.id === 'stint-running')).toMatchObject({
      status: 'finished',
      focusedMin: 50,
      endMin: 628,
    })
    await waitFor(() => expect(field()).toHaveFocus())
    await said('Stint saved, 50 minutes focused')
  },
}

/** AC-15, AC-16, AC-18: a popup open when time runs out stays behind the screen and is still there after. */
export const TimeUpOverPopup: Story = {
  loaders: [bootScenario(almostUpStint)],
  play: async ({ userEvent }) => {
    await openPopup(userEvent, 'stint-running')
    advance('Advance 1 second', 10)
    await timeUpScreen()
    await waitFor(() => expect(extendField()).toHaveFocus())
    await userEvent.keyboard('20{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Time’s up' })).toBeNull())
    await dialogCount(1)
    await expect(useSessionStore.getState().clock?.plannedMin).toBe(70)
    await waitFor(() => expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true))
    await said('20 minutes added')
  },
}

/** AC-8, AC-9, AC-11: with the date range panel open, pause and stop work, `K` does nothing and the panel stays. */
export const ShortcutsOverDateRange: Story = {
  loaders: [bootScenario(runningStint)],
  play: async ({ userEvent }) => {
    await userEvent.keyboard('c')
    const panel = await screen.findByRole('dialog', { name: 'Date range' })
    await userEvent.keyboard('k')
    await expect(panel.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard(pauseKeys)
    await expect(liveStint()?.status).toBe('paused')
    await userEvent.keyboard(stopKeys)
    await expect(useSessionStore.getState().clock).toBeNull()
    await expect(screen.getByRole('dialog', { name: 'Date range' })).toBeVisible()
  },
}
