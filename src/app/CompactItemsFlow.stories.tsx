import { StrictMode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { compactItems, type Scenario } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import App from './App'
import { bootScenario, DESKTOP, setViewport } from './shell/story-helpers'

// Tasks, routines, processes, reminders and notes in the real app (spec 0012). Today is Wed 16 Dec 2026 at 10:30.
const meta = {
  title: 'App/Compact items',
  component: App,
  parameters: { layout: 'fullscreen' },
  args: { now: STORY_NOW },
  render: (args) => (
    <StrictMode>
      <App {...args} />
    </StrictMode>
  ),
  loaders: [bootScenario(compactItems)],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }
const column = (date: string) => document.querySelector<HTMLElement>(`[data-column="${date}"]`) as HTMLElement
const row = (date: string, name: RegExp) => within(column(date)).getByRole('button', { name })
const noRow = (date: string, name: RegExp) => expect(within(column(date)).queryByRole('button', { name })).toBeNull()
/** The check mark beside a row. */
const checkOf = (date: string, name: RegExp) =>
  within(row(date, name).parentElement as HTMLElement).getByRole('checkbox')
const dialog = () => screen.findByRole('dialog', undefined, LOADING)
const noDialog = () => waitFor(() => expect(document.querySelectorAll('[role="dialog"]').length).toBe(0), LOADING)
const control = async (role: string, name: string | RegExp) =>
  within(await dialog()).findByRole(role, { name }, LOADING)
const focused = async (role: string, name: string) => {
  const element = await control(role, name)
  await waitFor(() => expect(element).toHaveFocus(), LOADING)
  return element
}

type User = {
  click: (element: Element) => Promise<void>
  keyboard: (text: string) => Promise<void>
  pointer: (actions: { target: Element; keys?: string; coords: { clientX: number; clientY: number } }[]) => Promise<void>
}

/** A primary press and release at `minute` in a week column (88 px an hour). */
async function clickSlot(userEvent: User, date: string, minute: number) {
  const target = column(date)
  const rect = target.getBoundingClientRect()
  const coords = { clientX: rect.left + 20, clientY: rect.top + (minute / 60) * 88 }
  await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
}

async function menuAction(userEvent: User, name: string) {
  await userEvent.click(await control('button', 'More actions'))
  await userEvent.click(await screen.findByRole(name === 'Remind me' ? 'menuitemcheckbox' : 'menuitem', { name }))
}

const TODAY = '2026-12-16'
const STRETCH = /^Routine, Morning stretch/

/** AC-1, AC-2: checking off on the grid opens nothing and touches only that day. */
export const CheckOffOnGrid: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(checkOf(TODAY, /^Task, Water the plants/))
    await expect(row(TODAY, /^Task, Water the plants/)).toHaveAccessibleName('Task, Water the plants, 12:30, Home')
    await userEvent.click(checkOf(TODAY, STRETCH))
    await expect(row(TODAY, STRETCH)).toHaveAccessibleName('Routine, Morning stretch, 07:30, done, daily, Home')
    await expect(row('2026-12-17', STRETCH)).toHaveAccessibleName('Routine, Morning stretch, 07:30, daily, Home')
    await expect(document.querySelector('[role="dialog"], [role="menu"]')).toBeNull()
    await expect(row(TODAY, STRETCH)).not.toHaveAttribute('aria-current')
  },
}

/** AC-1: with a popup open, a grid check leaves it open and keeps focus in it. */
export const CheckOffBehindAPopup: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, /^Note, Launch ideas/))
    const title = await focused('textbox', 'Title')
    await userEvent.click(checkOf(TODAY, /^Task, Water the plants/))
    await expect(checkOf(TODAY, /^Task, Water the plants/)).toHaveAttribute('aria-checked', 'false')
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(screen.getByRole('dialog')).toBeVisible()
    await expect(title).toHaveFocus()
  },
}

/** AC-1: a press on the icon targets the button. The icon is swapped on toggle, and a press on it closed the popup. */
export const CheckIconLeavesThePressToItsButton: Story = {
  play: async () => {
    const box = checkOf(TODAY, /^Task, Water the plants/)
    box.scrollIntoView({ block: 'center' })
    const icon = (box.querySelector('svg') as SVGSVGElement).getBoundingClientRect()
    await expect(document.elementFromPoint(icon.x + icon.width / 2, icon.y + icon.height / 2)).toBe(box)
  },
}

/** AC-8, AC-9: open, rename, `Enter` back to the row; an untouched task stays; a cleared one goes. */
export const TaskPopupFlow: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, /^Task, Water the plants/))
    await focused('textbox', 'Task')
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await expect(row(TODAY, /^Task, Water the plants/)).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await focused('textbox', 'Task')
    await userEvent.keyboard(' today{Enter}')
    await noDialog()
    await waitFor(() => expect(row(TODAY, /^Task, Water the plants today/)).toHaveFocus())

    await userEvent.keyboard('{Enter}')
    await focused('textbox', 'Task')
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}{Escape}')
    await noDialog()
    await noRow(TODAY, /^Task, Water the plants/)
    await waitFor(() => expect(column(TODAY)).toHaveFocus())
  },
}

/** AC-9: a click outside a cleared task removes it and creates nothing. */
export const TaskClearedByClickAway: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, /^Task, Water the plants/))
    const text = await focused('textbox', 'Task')
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
    await expect(text).toHaveValue('')
    await clickSlot(userEvent, '2026-12-14', 3 * 60)
    await noDialog()
    await expect(document.querySelector('[role="menu"]')).toBeNull()
    await noRow(TODAY, /^Task, Water the plants/)
  },
}

/** AC-10 to AC-12: a rename and a repeat change apply from the opened day on; earlier days keep theirs. */
export const RoutineSplit: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, STRETCH))
    await focused('textbox', 'Routine')
    await userEvent.keyboard(' x')
    await expect(row(TODAY, STRETCH)).toHaveAccessibleName(/^Routine, Morning stretch x,/)
    await expect(row('2026-12-17', STRETCH)).toHaveAccessibleName(/^Routine, Morning stretch x,/)
    await expect(row('2026-12-14', STRETCH)).toHaveAccessibleName(/^Routine, Morning stretch,/)
    await expect(screen.getByRole('dialog')).toBeVisible()

    await userEvent.click(await control('radio', 'Weekly'))
    await noRow('2026-12-17', STRETCH)
    await expect(row(TODAY, STRETCH)).toHaveAccessibleName(/, weekly, /)
    await expect(row('2026-12-14', STRETCH)).toHaveAccessibleName(/, daily, /)
    await userEvent.click(await control('radio', 'Daily'))
    await expect(row('2026-12-17', STRETCH)).toBeVisible()

    await menuAction(userEvent, 'Remind me')
    await expect(row(TODAY, STRETCH)).toHaveAccessibleName(/, reminder on, /)
    await menuAction(userEvent, 'Stop repeating')
    await noRow('2026-12-17', STRETCH)
    await expect(screen.getByRole('dialog')).toBeVisible()

    await userEvent.click(await control('button', 'More actions'))
    await expect(await screen.findByRole('menuitem', { name: 'Stop repeating' })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

    await menuAction(userEvent, 'Remove this day')
    await noDialog()
    await noRow(TODAY, STRETCH)
    await expect(row('2026-12-14', STRETCH)).toBeVisible()
    await waitFor(() => expect(column(TODAY)).toHaveFocus())
  },
}

/** AC-13, AC-14: the row follows the slider; deleting takes every day with it. */
export const ProcessFlow: Story = {
  play: async ({ userEvent }) => {
    const learn = /^Process, Learn the new design tool/
    await userEvent.click(row(TODAY, learn))
    await focused('textbox', 'Process')
    const slider = await control('slider', 'Progress')
    slider.focus()
    await userEvent.keyboard('{End}')
    await expect(row(TODAY, learn)).toHaveAccessibleName(/, 100%, done, reminder on, /)
    await userEvent.keyboard('{ArrowLeft}')
    await expect(row(TODAY, learn)).toHaveAccessibleName(/, 99%, reminder on, /)
    await expect(screen.getByRole('dialog')).toBeVisible()
    await menuAction(userEvent, 'Delete process')
    await noDialog()
    await expect(within(document.body).queryByRole('button', { name: learn })).toBeNull()
  },
}

/** AC-15, AC-17: `R` on an empty slot makes a reminder, ready to type; a new time moves it. */
export const CreateReminder: Story = {
  play: async ({ userEvent }) => {
    await clickSlot(userEvent, '2026-12-18', 3 * 60)
    await screen.findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('r')
    await focused('textbox', 'Message')
    await waitFor(() => expect(row('2026-12-18', /^Reminder, 03:00$/)).toBeVisible())
    await userEvent.click(await control('combobox', 'Time'))
    await userEvent.click(await screen.findByRole('option', { name: '04:00' }))
    await expect(row('2026-12-18', /^Reminder, 04:00$/)).toBeVisible()
    await userEvent.click(await control('textbox', 'Message'))
    await userEvent.keyboard('Call the bank')
    await expect(row('2026-12-18', /^Reminder, Call the bank, 04:00$/)).toBeVisible()
    await menuAction(userEvent, 'Delete reminder')
    await noDialog()
    await noRow('2026-12-18', /^Reminder, Call the bank/)
  },
}

/** AC-16: rename, write, pick a project, delete. */
export const NoteFlow: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, /^Note, Launch ideas/))
    await focused('textbox', 'Title')
    await userEvent.keyboard(' v2')
    await userEvent.click(await control('textbox', 'Note'))
    await userEvent.keyboard('{Control>}a{/Control}Ship it')
    await userEvent.click(await control('button', /^Project/))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Home' }))
    const note = row(TODAY, /^Note, Launch ideas v2/)
    await expect(note).toHaveAccessibleName('Note, Launch ideas v2, 15:00, Home')
    await expect(note).toHaveTextContent('Ship it')
    await menuAction(userEvent, 'Delete note')
    await noDialog()
    await noRow(TODAY, /^Note, Launch ideas/)
  },
}

/** AC-8, AC-18: by keyboard alone, `Enter` opens, `Space` checks, and app keys stay off. */
export const KeyboardCheckOff: Story = {
  play: async ({ canvas, userEvent }) => {
    row(TODAY, STRETCH).focus()
    await userEvent.keyboard('{Enter}')
    await focused('textbox', 'Routine')
    ;(await control('checkbox', 'Done')).focus()
    await userEvent.keyboard(' w')
    await expect(row(TODAY, STRETCH)).toHaveAccessibleName(/, done, /)
    await expect(canvas.getByRole('region', { name: /^Week of/ })).toBeVisible()
    await userEvent.keyboard('m')
    await expect(canvas.getByRole('region', { name: /^Week of/ })).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await expect(row(TODAY, STRETCH)).toHaveFocus()
  },
}

/** AC-8: the month view and its day popover open the same popups. */
export const MonthViewOpens: Story = {
  loaders: [bootScenario(compactItems, '?view=month')],
  play: async ({ userEvent }) => {
    const card = document.querySelector<HTMLElement>(`[data-day="${TODAY}"]`) as HTMLElement
    await userEvent.click(within(card).getByRole('button', { name: /^\+?\d+ (more )?items|items/ }))
    const list = await screen.findByRole('dialog')
    await userEvent.click(within(list).getByRole('button', { name: /^Task, Water the plants/ }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Task' })).toHaveFocus(), LOADING)
  },
}

/** The sample process started on Monday, so it shows on several days. */
const startedMonday: Scenario = (now) => {
  const base = compactItems(now)
  return {
    ...base,
    items: base.items.map((item) =>
      item.id === 'proc-learn' && item.type === 'process'
        ? { ...item, placement: { kind: 'day', date: '2026-12-14' } }
        : item,
    ),
    emptyDays: base.emptyDays.filter((date) => date !== '2026-12-14'),
  }
}

/** AC-8: a process shows on several days; its popup belongs to the row you clicked. */
export const ProcessOpensFromTheClickedDay: Story = {
  loaders: [bootScenario(startedMonday)],
  play: async ({ userEvent }) => {
    const learn = /^Process, Learn the new design tool/
    await userEvent.click(row('2026-12-14', learn))
    await focused('textbox', 'Process')
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await expect(row('2026-12-14', learn)).toHaveFocus()
  },
}

/** AC-10: clearing a routine's title keeps the routine, unlike a task. */
export const RoutineClearedStays: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(row(TODAY, STRETCH))
    await focused('textbox', 'Routine')
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}{Escape}')
    await noDialog()
    await expect(row(TODAY, /^Routine, untitled, 07:30/)).toHaveFocus()
  },
}

/** AC-1: a check in the month day popover leaves the list open and opens nothing over it. */
export const CheckOffInDayPopover: Story = {
  loaders: [bootScenario(compactItems, '?view=month')],
  play: async ({ userEvent }) => {
    const card = document.querySelector<HTMLElement>(`[data-day="${TODAY}"]`) as HTMLElement
    await userEvent.click(within(card).getByRole('button', { name: /^\+?\d+ (more )?items|items/ }))
    const list = await screen.findByRole('dialog')
    const task = within(list).getByRole('button', { name: /^Task, Water the plants/ })
    await userEvent.click(within(task.parentElement as HTMLElement).getByRole('checkbox'))
    await expect(task).toHaveAccessibleName('Task, Water the plants, 12:30, Home')
    await expect(screen.getAllByRole('dialog')).toHaveLength(1)
    await expect(list).toBeVisible()
  },
}
