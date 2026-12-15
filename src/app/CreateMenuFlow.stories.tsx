import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, waitFor, within } from 'storybook/test'
import { busyDay, emptyWeek, fullMonth, runningStint } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import App from './App'
import { bootScenario, DESKTOP, setReducedMotion, setViewport, storyHistory } from './shell/story-helpers'

// The create menu in the real app (spec 0009): a click on an empty slot, a pick, the new item selected in place.
// Today is Wed 16 Dec 2026 and the clock is fixed at 10:30 (`STORY_NOW`). Tuesday 15 December is empty in these
// fixtures, so a click there never lands on an item.
const meta = {
  title: 'App/Create menu',
  component: App,
  parameters: { layout: 'fullscreen' },
  args: { now: STORY_NOW },
  loaders: [bootScenario(busyDay)],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
    return async () => {
      await setReducedMotion(false)
    }
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

type Pointer = {
  pointer: (actions: { target: Element; keys?: string; coords: { clientX: number; clientY: number } }[]) => Promise<void>
}

// The modal menu hides the rest of the page from the accessibility tree, so its queries start at the body.
const body = () => within(document.body)
const openMenu = () => body().findByRole('menu', { name: /^Create on / })
const noMenu = () => waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull())
const itemCount = () => document.querySelectorAll('[data-item]').length
const column = (date: string) => document.querySelector<HTMLElement>(`[data-column="${date}"]`) as HTMLElement
const card = (date: string) => document.querySelector<HTMLElement>(`[data-day="${date}"]`) as HTMLElement

/** A primary press and release at `minute` in a week column (88 px an hour). */
async function clickSlot(userEvent: Pointer, date: string, minute: number) {
  const target = column(date)
  const rect = target.getBoundingClientRect()
  const coords = { clientX: rect.left + 20, clientY: rect.top + (minute / 60) * 88 }
  await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
}

/**
 * A whole press, release and click fired straight at `target`, even while the modal menu sets `pointer-events: none`
 * on the page. The worst case: a real browser sends the press to the page root, but the release and click can land
 * on `target` once the menu has let go.
 */
function pressThrough(target: Element, clientX: number, clientY: number) {
  const init = { bubbles: true, cancelable: true, clientX, clientY, button: 0, pointerType: 'mouse', isPrimary: true }
  fireEvent.pointerDown(target, init)
  fireEvent.mouseDown(target, init)
  fireEvent.pointerUp(target, init)
  fireEvent.mouseUp(target, init)
  fireEvent.click(target, init)
}

/** `pressThrough` at `minute` in a week column. */
function pressSlotThrough(date: string, minute: number) {
  const target = column(date)
  const rect = target.getBoundingClientRect()
  pressThrough(target, rect.left + 20, rect.top + (minute / 60) * 88)
}

/** A press and release on the empty header strip of a month card. */
async function clickCard(userEvent: Pointer, date: string) {
  const target = card(date).firstElementChild as HTMLElement
  const rect = target.getBoundingClientRect()
  const coords = { clientX: rect.right - 10, clientY: rect.top + 10 }
  await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
}

/** AC-1, AC-4, AC-6: a week click at about 11:20, `create Task`, an untitled task at 11:15, selected and focused. */
export const CreateTaskInWeek: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 11 * 60 + 20)
    const menu = await openMenu()
    await expect(menu).toHaveAccessibleName('Create on Tuesday 15 December at 11:15')
    await expect(body().getAllByRole('menuitem')).toHaveLength(4)
    await userEvent.click(body().getByRole('menuitem', { name: /create Task/ }))
    await noMenu()
    const task = await canvas.findByRole('button', { name: 'Task, untitled, 11:15' })
    await expect(column('2026-12-15').contains(task)).toBe(true)
    await expect(task).toHaveAttribute('aria-current', 'true')
    await waitFor(() => expect(task).toHaveFocus())
  },
}

/** AC-2, AC-4, AC-6, AC-7: a month click, `E`, a one hour event at the story time, its day the view's date. */
export const CreateEventInMonthByKey: Story = {
  loaders: [bootScenario(emptyWeek, '?view=month')],
  play: async ({ canvas, userEvent }) => {
    await clickCard(userEvent, '2026-12-17')
    await expect(await openMenu()).toHaveAccessibleName('Create on Thursday 17 December at 10:30')
    await waitFor(() => expect(body().getAllByRole('menuitem')[0]).toHaveFocus())
    await userEvent.keyboard('e')
    await noMenu()
    const event = await canvas.findByRole('button', { name: 'Event, untitled, 10:30 to 11:30' })
    await expect(card('2026-12-17').contains(event)).toBe(true)
    await expect(event).toHaveAttribute('aria-current', 'true')
    await waitFor(() => expect(event).toHaveFocus())
    await expect(card('2026-12-17')).toHaveAttribute('tabindex', '0')
  },
}

/** AC-2, AC-6: on a full card the new item joins `+N items` and focus goes to the day card. */
export const CreateOnFullMonthCard: Story = {
  loaders: [bootScenario(fullMonth, '?view=month')],
  play: async ({ userEvent }) => {
    const before = card('2026-12-10').getAttribute('aria-label')
    await clickCard(userEvent, '2026-12-10')
    await openMenu()
    await userEvent.click(body().getByRole('menuitem', { name: /create Note/ }))
    await noMenu()
    // Focus lands on the new row when the card shows it, else on the card (it joins `+N items`).
    await waitFor(() => expect(card('2026-12-10').contains(document.activeElement)).toBe(true))
    await expect(card('2026-12-10').getAttribute('aria-label')).not.toBe(before)
  },
}

/** AC-3, AC-5: with no live Stint, `create Stint` on a future slot makes a finished block; the Stint bar is unchanged. */
export const CreateStintOnFutureSlot: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-18', 3 * 60 + 5)
    await openMenu()
    await userEvent.click(body().getByRole('menuitem', { name: /create Stint/ }))
    await noMenu()
    const stint = await canvas.findByRole('button', { name: 'Stint, untitled, 03:00 to 04:00' })
    await expect(stint).toHaveAttribute('aria-current', 'true')
    await expect(canvas.getByRole('button', { name: /Start a Stint/ })).toBeVisible()
  },
}

/** AC-3: with a running Stint the menu has three rows and `S` does nothing (no pick, no Stats panel). */
export const LiveStintHidesStintRow: Story = {
  loaders: [bootScenario(runningStint)],
  play: async ({ canvas, userEvent }) => {
    const count = itemCount()
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    await expect(body().getAllByRole('menuitem').map((row) => row.textContent)).toEqual([
      'create TaskT',
      'create NoteN',
      'create EventE',
    ])
    await userEvent.keyboard('s')
    await expect(body().getByRole('menu')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await noMenu()
    await expect(canvas.queryByRole('complementary', { name: 'Stats' })).toBeNull()
    await expect(itemCount()).toBe(count)
  },
}

/** AC-4: a click at 23:45 makes an event that ends at midnight. */
export const EventCappedAtMidnight: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 23 * 60 + 50)
    await expect(await openMenu()).toHaveAccessibleName('Create on Tuesday 15 December at 23:45')
    await userEvent.keyboard('e')
    await noMenu()
    await expect(await canvas.findByRole('button', { name: 'Event, untitled, 23:45 to 24:00' })).toBeVisible()
  },
}

/** AC-7: Escape creates nothing and gives focus back; app keys do nothing while the menu is open. */
export const EscapeCreatesNothing: Story = {
  play: async ({ canvas, userEvent }) => {
    const count = itemCount()
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    await userEvent.keyboard('m')
    await userEvent.keyboard('p')
    await expect(body().getByRole('menu')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await noMenu()
    await expect(itemCount()).toBe(count)
    await expect(canvas.getByRole('region', { name: /^Week of/ })).toBeVisible()
    await expect(canvas.queryByRole('complementary', { name: 'Plan' })).toBeNull()
    await expect(storyHistory().read()).toBe('')
    // Back on the column the press focused.
    await waitFor(() => expect(column('2026-12-15')).toHaveFocus())
  },
}

async function clickAwayCreatesNothing(userEvent: Pointer) {
  const count = itemCount()
  await clickSlot(userEvent, '2026-12-15', 9 * 60)
  await openMenu()
  pressSlotThrough('2026-12-15', 14 * 60)
  await noMenu()
  // The click that closed it opened no second menu, even a moment later.
  await new Promise((resolve) => setTimeout(resolve, 300))
  await expect(document.querySelector('[role="menu"]')).toBeNull()
  await expect(itemCount()).toBe(count)
}

/** AC-8: a click away only closes the menu: nothing is made and no second menu opens. */
export const ClickAwayCreatesNothing: Story = {
  play: async ({ userEvent }) => {
    await clickAwayCreatesNothing(userEvent)
  },
}

/** AC-8 with no exit animation, so the menu leaves the page before the click of the same press lands. */
export const ClickAwayCreatesNothingReducedMotion: Story = {
  play: async ({ userEvent }) => {
    await setReducedMotion(true)
    await clickAwayCreatesNothing(userEvent)
  },
}

/** AC-8: a click on the bottom bar while the menu is open only closes it; Plan does not open. */
export const ClickOnBarOnlyCloses: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    const plan = canvas.getByRole('button', { name: /^Plan/, hidden: true })
    const rect = plan.getBoundingClientRect()
    pressThrough(plan, rect.left + 5, rect.top + 5)
    await noMenu()
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(canvas.queryByRole('complementary', { name: 'Plan' })).toBeNull()
  },
}

/** AC-8: a browser back while the menu is open closes it with nothing made. */
export const BackClosesMenu: Story = {
  loaders: [bootScenario(busyDay, '?date=2026-12-23')],
  play: async ({ canvas, userEvent }) => {
    const count = itemCount()
    await userEvent.keyboard('t')
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    storyHistory().back()
    await noMenu()
    await expect(canvas.getByRole('button', { name: /Dec 2026/ })).toHaveTextContent('21-27 Dec 2026')
    await expect(itemCount()).toBe(count)
  },
}
