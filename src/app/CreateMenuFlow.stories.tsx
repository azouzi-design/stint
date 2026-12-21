import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, waitFor, within } from 'storybook/test'
import { busyDay, emptyWeek, fullMonth, runningStint } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import App from './App'
import { bootScenario, DESKTOP, setViewport, storyHistory } from './shell/story-helpers'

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
    await expect(body().getAllByRole('menuitem')).toHaveLength(5)
    await userEvent.click(body().getByRole('menuitem', { name: /create Task/ }))
    await noMenu()
    const task = await canvas.findByRole('button', { name: 'Task, untitled, 11:15' })
    await expect(column('2026-12-15').contains(task)).toBe(true)
    await expect(task).toHaveAttribute('aria-current', 'true')
    // A task opens its popup, with the text ready to type (spec 0012 AC-8).
    await waitFor(() => expect(body().getByRole('textbox', { name: 'Task' })).toHaveFocus(), { timeout: 10_000 })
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
    // An event opens its popup, with the title ready to type (spec 0010).
    await waitFor(() => expect(body().getByRole('textbox', { name: 'Title' })).toHaveFocus(), { timeout: 10_000 })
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
    // Its popup opens even when it joins `+N items`, and closing it lands in the card.
    await waitFor(() => expect(body().getByRole('textbox', { name: 'Title' })).toHaveFocus(), { timeout: 10_000 })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(card('2026-12-10').contains(document.activeElement)).toBe(true))
    await expect(card('2026-12-10').getAttribute('aria-label')).not.toBe(before)
  },
}

/** AC-2, AC-7: an empty card clicked while the day popover is open closes it, and the menu's first row keeps focus. */
export const CreateAfterDayPopover: Story = {
  loaders: [bootScenario(busyDay, '?view=month')],
  play: async ({ userEvent }) => {
    await userEvent.click(card('2026-12-16').querySelector('[data-more]') as HTMLElement)
    await body().findByRole('dialog')
    await clickCard(userEvent, '2026-12-22')
    await openMenu()
    await waitFor(() => expect(body().queryByRole('dialog')).toBeNull())
    // The closing popover would take focus back a moment later, so wait before looking.
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(body().getAllByRole('menuitem')[0]).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(body().getAllByRole('menuitem')[1]).toHaveFocus()
    await expect(card('2026-12-22')).toHaveAttribute('tabindex', '0')
    await userEvent.keyboard('{Escape}')
    await noMenu()
    await waitFor(() => expect(card('2026-12-22')).toHaveFocus())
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
    await expect(canvas.getByRole('textbox', { name: 'Start a Stint' })).toBeVisible()
  },
}

/** AC-3: with a running Stint the menu has four rows and `S` does nothing (no pick, no Stats panel). */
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
      'create ReminderR',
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
  // Focus goes back to the column the press focused.
  await waitFor(() => expect(column('2026-12-15')).toHaveFocus())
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
  // The same token reduced motion clears. Not emulated through CDP: that call can stall past the test timeout while
  // other test files run, and a timed out story leaves every animation after it paused.
  beforeEach: () => {
    const still = document.createElement('style')
    still.textContent = ':root { --animate-popup-out: none; }'
    document.head.append(still)
    return () => still.remove()
  },
  play: async ({ userEvent }) => {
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

/** AC-1: a right click opens no create menu (spec 0015: it opens the Paste only item menu), and a late minute rounds down to its quarter hour. */
export const RightClickAndQuarterRounding: Story = {
  play: async ({ userEvent }) => {
    const target = column('2026-12-15')
    const rect = target.getBoundingClientRect()
    const coords = { clientX: rect.left + 20, clientY: rect.top + 9 * 88 }
    await userEvent.pointer([{ target, coords }, { keys: '[MouseRight]', target, coords }])
    await waitFor(() => expect(document.querySelector('[role="menu"]')).toHaveAccessibleName('Item'))
    await userEvent.keyboard('{Escape}')
    await noMenu()
    await new Promise((resolve) => setTimeout(resolve, 300))
    await clickSlot(userEvent, '2026-12-15', 9 * 60 + 59)
    await expect(await openMenu()).toHaveAccessibleName('Create on Tuesday 15 December at 09:45')
    await userEvent.keyboard('{Escape}')
    await noMenu()
  },
}

/** AC-2: a past day still takes the time of day now; a greyed day of another month opens nothing. */
export const MonthPastAndGreyedDays: Story = {
  loaders: [bootScenario(emptyWeek, '?view=month')],
  play: async ({ userEvent }) => {
    await clickCard(userEvent, '2026-11-30')
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(document.querySelector('[role="menu"]')).toBeNull()
    await clickCard(userEvent, '2026-12-08')
    await expect(await openMenu()).toHaveAccessibleName('Create on Tuesday 8 December at 10:30')
    await userEvent.keyboard('{Escape}')
    await noMenu()
  },
}

/** AC-7: Enter and Space pick the highlighted row. */
export const EnterAndSpacePick: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    await waitFor(() => expect(body().getAllByRole('menuitem')[0]).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(body().getAllByRole('menuitem')[1]).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await noMenu()
    await expect(await canvas.findByRole('button', { name: 'Task, untitled, 09:00' })).toHaveAttribute('aria-current', 'true')
    // The new task's popup is open: close it, or the next press would only close it.
    await waitFor(() => expect(body().getByRole('textbox', { name: 'Task' })).toHaveFocus(), { timeout: 10_000 })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(body().queryByRole('dialog')).toBeNull())

    await clickSlot(userEvent, '2026-12-15', 14 * 60)
    await openMenu()
    await waitFor(() => expect(body().getAllByRole('menuitem')[0]).toHaveFocus())
    await userEvent.keyboard(' ')
    await noMenu()
    await expect(await canvas.findByRole('button', { name: 'Stint, untitled, 14:00 to 15:00' })).toBeVisible()
  },
}

/** AC-7, AC-8: app keys and arrows do nothing behind the open menu, and the page does not scroll. */
export const PageHoldsStillWhileOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 9 * 60)
    await openMenu()
    await waitFor(() => expect(body().getAllByRole('menuitem')[0]).toHaveFocus())
    // S, T, N, E and R are left out: they are the menu's own row keys.
    await userEvent.keyboard('wmckp{ArrowLeft}{ArrowRight}')
    await expect(body().getByRole('menu')).toBeVisible()
    await expect(document.querySelector('[role="dialog"]')).toBeNull()
    await expect(storyHistory().read()).toBe('')
    // A wheel over the grid is swallowed (`fireEvent` returns false for a prevented event).
    await expect(fireEvent.wheel(column('2026-12-15'), { deltaY: 200 })).toBe(false)
    await userEvent.keyboard('{Escape}')
    await noMenu()
    await expect(canvas.getByRole('region', { name: /^Week of/ })).toBeVisible()
    await expect(fireEvent.wheel(column('2026-12-15'), { deltaY: 200 })).toBe(true)
  },
}

/** AC-6: an item made just under the header is scrolled clear of it. */
export const NewItemScrollsClearOfHeader: Story = {
  play: async ({ canvas, userEvent }) => {
    const target = column('2026-12-15')
    const scroller = target.closest('.overflow-y-auto') as HTMLElement
    const header = scroller.querySelector('.sticky') as HTMLElement
    // 09:00 sits just above the header's lower edge, so its slot starts out partly covered.
    scroller.scrollTop = 9 * 88 + 10
    const coords = { clientX: target.getBoundingClientRect().left + 20, clientY: header.getBoundingClientRect().bottom + 2 }
    await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
    await openMenu()
    await waitFor(() => expect(body().getAllByRole('menuitem')[0]).toHaveFocus())
    await userEvent.keyboard('t')
    await noMenu()
    const task = await canvas.findByRole('button', { name: 'Task, untitled, 09:00' })
    await waitFor(() => expect(body().getByRole('textbox', { name: 'Task' })).toHaveFocus(), { timeout: 10_000 })
    await waitFor(() =>
      expect(Math.round(task.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
        Math.round(header.getBoundingClientRect().bottom),
      ),
    )
  },
}
