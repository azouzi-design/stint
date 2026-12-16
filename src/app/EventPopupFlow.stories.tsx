import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { deleteItem, findEvent } from '@/data'
import { busyDay, fullMonth } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import App from './App'
import { bootScenario, DESKTOP, setViewport, storyHistory } from './shell/story-helpers'

// The event popup in the real app (spec 0010). Today is Wed 16 Dec 2026 at 10:30. The busy week holds `Kickoff call`
// today and the repeating `Everyaisle weekly` on Monday 14 December.
const meta = {
  title: 'App/Event popup',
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

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }

const dialog = (name: string | RegExp) => screen.findByRole('dialog', { name }, LOADING)
// Counts, not elements: the story runner copies what `expect` gets, too slow for a DOM node in a retry loop.
const dialogCount = (count: number) =>
  waitFor(() => expect(document.querySelectorAll('[role="dialog"]').length).toBe(count), LOADING)
const noDialog = () => dialogCount(0)
const noMenu = () => expect(document.querySelector('[role="menu"]')).toBeNull()
const titleBox = () => within(screen.getByRole('dialog')).getByRole('textbox', { name: 'Title' })
const column = (date: string) => document.querySelector<HTMLElement>(`[data-column="${date}"]`) as HTMLElement
const card = (date: string) => document.querySelector<HTMLElement>(`[data-day="${date}"]`) as HTMLElement
const itemIn = (scope: HTMLElement, name: RegExp) => within(scope).getByRole('button', { name })

type Pointer = {
  pointer: (actions: { target: Element; keys?: string; coords: { clientX: number; clientY: number } }[]) => Promise<void>
}

/** A primary press and release at `minute` in a week column (88 px an hour). */
async function clickSlot(userEvent: Pointer, date: string, minute: number) {
  const target = column(date)
  const rect = target.getBoundingClientRect()
  const coords = { clientX: rect.left + 20, clientY: rect.top + (minute / 60) * 88 }
  await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
}

/** AC-1, AC-3, AC-6, AC-12: open beside the item, rename, move an hour later, Escape back to the item. */
export const EditInWeek: Story = {
  play: async ({ userEvent }) => {
    const item = itemIn(column('2026-12-16'), /^Event, Kickoff call/)
    await userEvent.click(item)
    const popup = await dialog('Kickoff call')
    await waitFor(() => expect(titleBox()).toHaveFocus())
    await waitFor(() =>
      expect(popup.getBoundingClientRect().left).toBeGreaterThanOrEqual(item.getBoundingClientRect().right),
    )
    await userEvent.type(titleBox(), ' today')
    await expect(item).toHaveAccessibleName(/Kickoff call today, 08:30 to 09:00/)
    await userEvent.click(within(popup).getByRole('combobox', { name: 'Start' }))
    await userEvent.click(await screen.findByRole('option', { name: '09:30' }))
    await expect(item).toHaveAccessibleName(/09:30 to 10:00/)
    await expect(await dialog('Kickoff call today')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await waitFor(() => expect(item).toHaveFocus())
  },
}

/** AC-6: a time picked far from the view scrolls the grid to the event; the popup stays with its focus. */
export const TimeMovedOutOfView: Story = {
  play: async ({ userEvent }) => {
    const item = itemIn(column('2026-12-16'), /^Event, Kickoff call/)
    await userEvent.click(item)
    const popup = await dialog('Kickoff call')
    const start = within(popup).getByRole('combobox', { name: 'Start' })
    await userEvent.click(start)
    await userEvent.click(await screen.findByRole('option', { name: '22:00' }))
    await waitFor(() => expect(item).toHaveAccessibleName(/22:00 to 22:30/))
    await waitFor(() => expect(item.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight))
    await waitFor(() => expect(start).toHaveFocus())
    await expect(popup).toBeVisible()
  },
}

/** AC-1: with one event open, another opens in its place with its title focused; a task takes its place. */
export const SwitchAndClose: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(itemIn(column('2026-12-16'), /^Event, Kickoff call/))
    await dialog('Kickoff call')
    const lunch = itemIn(column('2026-12-16'), /^Event, Lunch break/)
    await userEvent.click(lunch)
    await dialog('Lunch break')
    await dialogCount(1)
    // The first popup's focus return runs a tick later; the new title keeps focus.
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(titleBox()).toHaveFocus()
    // A click on the open event keeps it; Enter goes back into the title.
    await userEvent.click(lunch)
    await expect(screen.getByRole('dialog', { name: 'Lunch break' })).toBeVisible()
    await expect(lunch).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(titleBox()).toHaveFocus())
    await userEvent.click(itemIn(column('2026-12-16'), /^Task, Send the recap/))
    await dialog('Task, Send the recap')
    await dialogCount(1)
  },
}

/** AC-12, AC-13: app shortcuts stay off, a click on an empty slot only closes, the next one opens the create menu. */
export const DismissAndShortcuts: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(itemIn(column('2026-12-16'), /^Event, Kickoff call/))
    const popup = await dialog('Kickoff call')
    within(popup).getByRole('button', { name: /^Project/ }).focus()
    await userEvent.keyboard('m{ArrowRight}')
    await expect(column('2026-12-16')).not.toBeNull()
    await expect(screen.getByRole('dialog')).toBeVisible()
    await clickSlot(userEvent, '2026-12-15', 11 * 60)
    await noDialog()
    noMenu()
    await clickSlot(userEvent, '2026-12-15', 11 * 60)
    await within(document.body).findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => noMenu())
  },
}

/** AC-12: a view change closes it. */
export const ClosesOnViewChange: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(itemIn(column('2026-12-16'), /^Event, Kickoff call/))
    await dialog('Kickoff call')
    await userEvent.click(canvas.getByRole('button', { name: /Dec 2026/ }))
    await screen.findByRole('dialog', { name: 'Date range' })
    await userEvent.keyboard('m')
    await waitFor(() => expect(document.querySelector('[data-title]') === null).toBe(true), LOADING)
    await expect(storyHistory().read()).toBe('?view=month')
  },
}

/** AC-9, AC-12: a copy renames the whole series; `Does not repeat` keeps the popup on the event itself. */
export const RepeatingCopy: Story = {
  loaders: [bootScenario(busyDay, '?date=2026-12-23')],
  play: async ({ userEvent }) => {
    const copy = itemIn(column('2026-12-21'), /Everyaisle weekly/)
    await userEvent.click(copy)
    const popup = await dialog('Everyaisle weekly')
    await userEvent.type(titleBox(), ' sync')
    await expect(copy).toHaveAccessibleName(/Everyaisle weekly sync/)
    await userEvent.click(within(popup).getByRole('button', { name: 'Repeat: weekly' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Does not repeat' }))
    await waitFor(() => expect(copy.isConnected).toBe(false))
    await expect(await dialog('Everyaisle weekly sync')).toBeVisible()
    // The menu is still leaving for a moment, and would take the Escape.
    await waitFor(() => expect(document.querySelectorAll('[role="menu"]').length).toBe(0))
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await waitFor(() => expect(column('2026-12-21')).toHaveFocus())
  },
}

/** AC-11: deleting from a copy removes every copy and moves focus to the opened day. */
export const DeleteSeries: Story = {
  loaders: [bootScenario(busyDay, '?date=2026-12-23')],
  play: async ({ userEvent }) => {
    await userEvent.click(itemIn(column('2026-12-21'), /Everyaisle weekly/))
    const popup = await dialog('Everyaisle weekly')
    await userEvent.click(within(popup).getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete event' }))
    await noDialog()
    await expect(within(column('2026-12-21')).queryByRole('button', { name: /Everyaisle weekly/ })).toBeNull()
    await waitFor(() => expect(column('2026-12-21')).toHaveFocus())
  },
}

/** AC-14: a new event opens with an empty title focused. */
export const CreateOpensPopup: Story = {
  play: async ({ canvas, userEvent }) => {
    await clickSlot(userEvent, '2026-12-15', 11 * 60)
    await within(document.body).findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('e')
    await dialog('untitled')
    await waitFor(() => expect(titleBox()).toHaveFocus())
    await userEvent.type(titleBox(), 'Dentist')
    await expect(await canvas.findByRole('button', { name: /^Event, Dentist, 11:00 to 12:00/ })).toBeVisible()
  },
}

/** AC-1: in the month view a row opens beside it; a row from the day popover closes the popover and sits by the card. */
export const MonthAndDayPopover: Story = {
  loaders: [bootScenario(busyDay, '?view=month')],
  play: async ({ userEvent }) => {
    await userEvent.click(card('2026-12-16').querySelector('[data-more]') as HTMLElement)
    const list = await dialog(/Wednesday 16 December/)
    await userEvent.click(itemIn(list, /^Event, Customer call/))
    await dialog('Customer call')
    await dialogCount(1)
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(titleBox()).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await waitFor(() => expect(card('2026-12-16')).toHaveFocus())
    await userEvent.click(itemIn(card('2026-12-21'), /Everyaisle weekly/))
    await dialog('Everyaisle weekly')
  },
}

type User = Parameters<NonNullable<Story['play']>>[0]['userEvent']

const kickoff = () => itemIn(column('2026-12-16'), /^Event, Kickoff call/)

/** Opens `Kickoff call` and waits until it has settled with its title focused. */
async function openKickoff(userEvent: User): Promise<HTMLElement> {
  await userEvent.click(kickoff())
  const popup = await dialog('Kickoff call')
  await waitFor(() => expect(titleBox()).toHaveFocus())
  return popup
}

/** AC-1, AC-12: `Enter` on a focused event opens it, the close button returns focus, `Enter` on a task closes. */
export const KeyboardOpenAndClose: Story = {
  play: async ({ userEvent }) => {
    const item = kickoff()
    item.focus()
    await userEvent.keyboard('{Enter}')
    const popup = await dialog('Kickoff call')
    await userEvent.click(within(popup).getByRole('button', { name: 'Close' }))
    await noDialog()
    await waitFor(() => expect(item).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await dialog('Kickoff call')
    itemIn(column('2026-12-16'), /^Task, Send the recap/).focus()
    await noDialog()
  },
}

/** AC-13: no app shortcut fires from the popup, and an arrow on a grid item moves on and closes it. */
export const EveryShortcutStaysOff: Story = {
  play: async ({ userEvent }) => {
    const popup = await openKickoff(userEvent)
    within(popup).getByRole('button', { name: 'More actions' }).focus()
    const before = storyHistory().read()
    await userEvent.keyboard('wmtcksp{ArrowLeft}{ArrowRight}')
    await expect(storyHistory().read()).toBe(before)
    await expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    await expect(document.querySelector('aside')).toBeNull()
    const item = kickoff()
    await userEvent.click(item)
    await expect(item).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(item).not.toHaveFocus()
    await noDialog()
  },
}

/** AC-12: a click on another control closes it and focus stays where the click put it. */
export const OutsideClickLeavesFocus: Story = {
  play: async ({ canvas, userEvent }) => {
    await openKickoff(userEvent)
    const plan = canvas.getByRole('button', { name: /^Plan/ })
    await userEvent.click(plan)
    await noDialog()
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(plan).toHaveFocus()
  },
}

/** AC-12: with a finger too, a tap on an empty slot only closes. */
export const TouchTapOnlyCloses: Story = {
  play: async ({ userEvent }) => {
    await openKickoff(userEvent)
    const target = column('2026-12-15')
    const rect = target.getBoundingClientRect()
    const coords = { clientX: rect.left + 20, clientY: rect.top + 11 * 88 }
    await userEvent.pointer([{ keys: '[TouchA]', target, coords }])
    await noDialog()
    await new Promise((resolve) => setTimeout(resolve, 200))
    noMenu()
    await userEvent.pointer([{ keys: '[TouchA]', target, coords }])
    await within(document.body).findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => noMenu())
  },
}

/** AC-12: browser back closes it. */
export const ClosesOnBrowserBack: Story = {
  play: async ({ userEvent }) => {
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(column('2026-12-21')).not.toBeNull())
    await userEvent.click(itemIn(column('2026-12-21'), /Everyaisle weekly/))
    await dialog('Everyaisle weekly')
    storyHistory().back()
    await noDialog()
  },
}

/** AC-12: when the event disappears the popup closes and the day takes focus. */
export const ClosesWhenEventGone: Story = {
  play: async ({ userEvent }) => {
    const id = kickoff().getAttribute('data-item') as string
    await openKickoff(userEvent)
    await expect(findEvent(id)).toBeDefined()
    deleteItem(id)
    await noDialog()
    await waitFor(() => expect(column('2026-12-16')).toHaveFocus())
  },
}

/** AC-1: the popup hides while its event is scrolled out of the grid, and comes back with it. */
export const HidesWhileScrolledAway: Story = {
  play: async ({ userEvent }) => {
    const popup = await openKickoff(userEvent)
    let scroller = column('2026-12-16').parentElement as HTMLElement
    while (getComputedStyle(scroller).overflowY !== 'auto') scroller = scroller.parentElement as HTMLElement
    const home = scroller.scrollTop
    scroller.scrollTop = scroller.scrollHeight
    await waitFor(() => expect(popup).not.toBeVisible())
    scroller.scrollTop = home
    await waitFor(() => expect(popup).toBeVisible())
  },
}

/** AC-3: a title of only spaces shows as `untitled` on the grid, on screen and to a screen reader. */
export const BlankTitle: Story = {
  play: async ({ userEvent }) => {
    const item = kickoff()
    await openKickoff(userEvent)
    await userEvent.clear(titleBox())
    await userEvent.type(titleBox(), '   ')
    await expect(item).toHaveTextContent('untitled')
    await expect(item).toHaveAccessibleName(/^Event, untitled, /)
  },
}

/** AC-10, AC-15: a picked project retints the event on the grid, and no edit is written to browser storage. */
export const ProjectRetintsAndNothingStored: Story = {
  play: async ({ userEvent }) => {
    const storedKeys = () => JSON.stringify([Object.keys(localStorage), Object.keys(sessionStorage)])
    const keysBefore = storedKeys()
    const item = kickoff()
    const popup = await openKickoff(userEvent)
    const tint = getComputedStyle(item).backgroundColor
    await userEvent.click(within(popup).getByRole('button', { name: 'Project: Product' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Research' }))
    await waitFor(() => expect(getComputedStyle(item).backgroundColor).not.toBe(tint))
    await expect(storedKeys()).toBe(keysBefore)
  },
}

/** AC-9: a monthly event shows again on the same day of the next month, in the month view. */
export const MonthlyInMonthView: Story = {
  loaders: [bootScenario(busyDay, '?view=month')],
  play: async ({ userEvent }) => {
    await userEvent.click(card('2026-12-16').querySelector('[data-more]') as HTMLElement)
    const list = await dialog(/Wednesday 16 December/)
    await userEvent.click(itemIn(list, /^Event, Customer call/))
    const popup = await dialog('Customer call')
    await userEvent.click(within(popup).getByRole('button', { name: 'Repeat: off' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Monthly' }))
    await waitFor(() => expect(within(popup).getByRole('button', { name: 'Repeat: monthly' })).toBeVisible())
    await waitFor(() => expect(document.querySelectorAll('[role="menu"]').length).toBe(0))
    await userEvent.keyboard('{Escape}')
    await noDialog()
    // Focus is back on the day card, where the arrows move between days: leave it to page to the next month.
    await waitFor(() => expect(card('2026-12-16')).toHaveFocus())
    card('2026-12-16').blur()
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(card('2027-01-16')).not.toBeNull())
    await expect(card('2027-01-16').getAttribute('aria-label')).toMatch(/16 January/)
    const more = card('2027-01-16').querySelector<HTMLElement>('[data-more]')
    if (more !== null) await userEvent.click(more)
    const scope = more === null ? card('2027-01-16') : await dialog(/16 January/)
    await expect(itemIn(scope, /^Event, Customer call/)).toBeVisible()
  },
}

/** AC-14: a new event counted in `+N items` opens beside its day card. */
export const CreateOnFullMonthCard: Story = {
  loaders: [bootScenario(fullMonth, '?view=month')],
  play: async ({ userEvent }) => {
    const day = card('2026-12-10')
    const target = day.firstElementChild as HTMLElement
    const rect = target.getBoundingClientRect()
    const coords = { clientX: rect.right - 10, clientY: rect.top + 10 }
    await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
    await within(document.body).findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('e')
    const popup = await dialog('untitled')
    await waitFor(() => expect(titleBox()).toHaveFocus())
    // Beside the card: 8 to its right, or flipped to its left near the edge.
    await waitFor(() => {
      const box = popup.getBoundingClientRect()
      const anchor = day.getBoundingClientRect()
      return expect(box.left >= anchor.right || box.right <= anchor.left).toBe(true)
    })
  },
}
