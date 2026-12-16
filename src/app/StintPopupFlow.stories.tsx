import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { findStint } from '@/data'
import { useDataStore } from '@/data/data-store'
import { busyDay, runningStint, stintDetails } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import App from './App'
import { bootScenario, DESKTOP, setViewport } from './shell/story-helpers'

// The Stint popup in the real app (spec 0011). Today is Wed 16 Dec 2026 at 10:30; `Write the research brief` sits on
// Monday 14 December with three tasks, all done.
const meta = {
  title: 'App/Stint popup',
  component: App,
  parameters: { layout: 'fullscreen' },
  args: { now: STORY_NOW },
  loaders: [bootScenario(runningStint)],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>
type User = Parameters<NonNullable<Story['play']>>[0]['userEvent']

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }

const dialog = (name: string | RegExp) => screen.findByRole('dialog', { name }, LOADING)
// Counts, not elements: the story runner copies what `expect` gets, too slow for a DOM node in a retry loop.
const dialogCount = (count: number) =>
  waitFor(() => expect(document.querySelectorAll('[role="dialog"]').length).toBe(count), LOADING)
const noDialog = () => dialogCount(0)
const inDialog = () => within(screen.getByRole('dialog'))
const titleBox = () => inDialog().getByRole('textbox', { name: 'Title' })
const addLine = () => inDialog().getByRole('textbox', { name: 'Add a task' })
const item = (id: string) => document.querySelector<HTMLElement>(`[data-item="${id}"]`) as HTMLElement
const column = (date: string) => document.querySelector<HTMLElement>(`[data-column="${date}"]`) as HTMLElement
const brief = () => item('stint-done-tasks')
/** The chips of the brief's block, as `focused done/total`. */
const chips = () => brief().lastElementChild?.textContent

/** Opens a Stint from the keyboard (an item over its middle would take a pointer click) and waits for the title. */
async function open(userEvent: User, id: string, name: string | RegExp): Promise<HTMLElement> {
  item(id).focus()
  await userEvent.keyboard('{Enter}')
  const popup = await dialog(name)
  await within(popup).findByRole('textbox', { name: 'Notes' }, LOADING)
  await waitFor(() => expect(titleBox()).toHaveFocus())
  return popup
}

const openBrief = (userEvent: User) => open(userEvent, 'stint-done-tasks', /Write the research brief/)

/** AC-7, AC-9 to AC-11: open beside the block, rename, uncheck a task, add one, `Escape` back to the block. */
export const EditInWeek: Story = {
  play: async ({ userEvent }) => {
    const popup = await openBrief(userEvent)
    await waitFor(() =>
      expect(popup.getBoundingClientRect().left).toBeGreaterThanOrEqual(brief().getBoundingClientRect().right),
    )
    await userEvent.type(titleBox(), ' v2')
    await expect(brief()).toHaveAccessibleName(/^Stint, Write the research brief v2, /)
    await expect(chips()).toBe('47m3/3')
    await userEvent.click(inDialog().getByRole('checkbox', { name: 'Write the summary' }))
    await expect(chips()).toBe('47m2/3')
    await userEvent.type(addLine(), 'Send it{Enter}')
    await expect(chips()).toBe('47m2/4')
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await waitFor(() => expect(brief()).toHaveFocus())
  },
}

/** AC-10, AC-11: closing keeps what was left in the add line and drops a task cleared to blank. */
export const PendingTextOnClose: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    await userEvent.type(addLine(), 'Typed then escaped')
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await expect(brief()).toHaveAccessibleName(/3 of 4 tasks done/)
    await openBrief(userEvent)
    await userEvent.clear(inDialog().getAllByRole('textbox', { name: 'Task' })[0])
    await userEvent.click(document.querySelector('[data-column="2026-12-17"]') as HTMLElement)
    await noDialog()
    await waitFor(() => expect(brief()).toHaveAccessibleName(/2 of 3 tasks done/))
    // Opening and closing without typing changes nothing.
    await openBrief(userEvent)
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await expect(brief()).toHaveAccessibleName(/2 of 3 tasks done/)
  },
}

/** AC-10: `Escape` straight from a task cleared to blank removes it. */
export const ClearedTaskOnEscape: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    await userEvent.clear(inDialog().getAllByRole('textbox', { name: 'Task' })[0])
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await waitFor(() => expect(brief()).toHaveAccessibleName(/2 of 2 tasks done/))
  },
}

/** AC-7, AC-11: text left in the add line goes to the Stint it was typed in when another item takes the popup. */
export const PendingTextOnSwitch: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    await userEvent.type(addLine(), 'For the brief')
    await userEvent.click(within(column('2026-12-14')).getByRole('button', { name: /^Event, Planning check in/ }))
    await dialog('Planning check in')
    await dialogCount(1)
    await expect(brief()).toHaveAccessibleName(/3 of 4 tasks done/)

    // Stint to Stint: the new popup starts with an empty add line.
    await open(userEvent, 'stint-running', /Draft the onboarding copy/)
    await userEvent.type(addLine(), 'For the draft')
    await openBrief(userEvent)
    await dialogCount(1)
    await expect(addLine()).toHaveValue('')
    await expect(item('stint-running')).toHaveAccessibleName(/1 of 4 tasks done/)
    await expect(brief()).toHaveAccessibleName(/3 of 4 tasks done/)
  },
}

/** AC-12, AC-17: notes stay with their Stint after the popup closes and opens again. */
export const NotesKeptAcrossReopen: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    const notes = () => inDialog().getByRole('textbox', { name: 'Notes' })
    await userEvent.click(notes())
    await userEvent.type(notes(), 'Ask about pricing')
    await waitFor(() => expect(JSON.stringify(findStint('stint-done-tasks')?.notes)).toContain('Ask about pricing'))
    await userEvent.keyboard('{Escape}')
    await noDialog()
    await openBrief(userEvent)
    await expect(notes()).toHaveTextContent('Ask about pricing')

    await open(userEvent, 'stint-running', /Draft the onboarding copy/)
    await expect(notes()).not.toHaveTextContent('Ask about pricing')
  },
}

const pickProject = async (userEvent: User, from: string, to: string) => {
  await userEvent.click(inDialog().getByRole('button', { name: from }))
  await userEvent.click(await screen.findByRole('menuitemradio', { name: to }))
  await waitFor(() => expect(inDialog().getByRole('button', { name: `Project: ${to}` })).toBeVisible())
}

/** AC-14: the heart retints a finished block; the running one stays black. Existing tasks keep their project. */
export const ProjectFromTheHeart: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    await expect(brief()).toHaveClass('bg-project-violet-tint')
    const taskProject = () =>
      useDataStore.getState().items.find((entry) => entry.id === 'stint-done-tasks-task-1')?.projectId
    await pickProject(userEvent, 'Project: Research', 'Writing')
    await expect(brief()).not.toHaveClass('bg-project-violet-tint')
    await expect(brief()).toHaveAccessibleName(/, Writing$/)
    await expect(taskProject()).toBe('proj-research')

    await open(userEvent, 'stint-running', /Draft the onboarding copy/)
    await pickProject(userEvent, 'Project: Product', 'Writing')
    await expect(item('stint-running')).toHaveClass('bg-inverse')
    await expect(item('stint-running')).toHaveAccessibleName(/, Writing$/)
  },
}

/** AC-7: an event and a Stint swap places, one popup at a time, each with its title focused. */
export const SwitchWithAnEvent: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    const event = within(column('2026-12-14')).getByRole('button', { name: /^Event, Planning check in/ })
    await userEvent.click(event)
    await dialog('Planning check in')
    await dialogCount(1)
    await openBrief(userEvent)
    await dialogCount(1)
  },
}

/** AC-15, AC-17: `Delete Stint` takes its tasks with it and focus moves to the day. */
export const DeleteWithTasks: Story = {
  loaders: [bootScenario(stintDetails)],
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    await userEvent.type(addLine(), 'Left in the add line')
    await userEvent.click(inDialog().getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete Stint' }))
    await noDialog()
    await expect(findStint('stint-done-tasks')).toBeUndefined()
    await expect(brief()).toBeNull()
    await waitFor(() => expect(column('2026-12-14')).toHaveFocus())
  },
}

function Ticking() {
  // A quarter hour after the fixture's moment, so the live block is tall enough for its chips.
  const [now, setNow] = useState(() => new Date(STORY_NOW.getTime() + 15 * 60_000))
  return (
    <>
      <App now={now} />
      <button type="button" className="sr-only" data-tick="" onClick={() => setNow(new Date(now.getTime() + 60_000))}>
        Next minute
      </button>
    </>
  )
}

/** AC-13: the running Stint's popup reads the live time, and it moves with the block on a tick. */
export const LiveTickWhileOpen: Story = {
  render: () => <Ticking />,
  play: async ({ userEvent }) => {
    const popup = await open(userEvent, 'stint-running', 'Draft the onboarding copy')
    await expect(popup).toHaveTextContent('Focused 40m of 50m')
    await expect(popup).toHaveTextContent('10:05 - now')
    // A click outside would close the popup, so the tick is sent without a pointer.
    ;(document.querySelector('[data-tick]') as HTMLElement).click()
    await waitFor(() => expect(popup).toHaveTextContent('Focused 41m of 50m'))
    await expect(item('stint-running')).toHaveTextContent('41m/50m')
  },
}

/** AC-7, AC-9: a Stint made from the grid opens with an empty title to type into (none is running that week). */
export const CreateOpensPopup: Story = {
  loaders: [bootScenario(busyDay)],
  play: async ({ canvas, userEvent }) => {
    const target = column('2026-12-15')
    const rect = target.getBoundingClientRect()
    const coords = { clientX: rect.left + 20, clientY: rect.top + 11 * 88 }
    await userEvent.pointer([{ target, coords }, { keys: '[MouseLeft]', target, coords }])
    await within(document.body).findByRole('menu', { name: /^Create on / })
    await userEvent.keyboard('s')
    await dialog('untitled')
    await waitFor(() => expect(titleBox()).toHaveFocus())
    await expect(titleBox()).toHaveAttribute('placeholder', 'Name this Stint')
    // AC-13: a planned block with nothing in it still fills all three cells.
    await expect(screen.getByRole('dialog')).toHaveTextContent('Focused 0m')
    await expect(screen.getByRole('dialog')).toHaveTextContent('0 of 0 tasks done')
    await expect(screen.getByRole('dialog')).toHaveTextContent('11:00 to 12:00')
    await userEvent.type(titleBox(), 'Deep focus')
    await expect(await canvas.findByRole('button', { name: /^Stint, Deep focus, 11:00 to 12:00/ })).toBeVisible()
  },
}

/** AC-16: no app shortcut fires from the popup. */
export const ShortcutsStayOff: Story = {
  play: async ({ userEvent }) => {
    await openBrief(userEvent)
    inDialog().getByRole('button', { name: 'More actions' }).focus()
    await userEvent.keyboard('wmtcksp{ArrowLeft}{ArrowRight}')
    await dialogCount(1)
    await expect(column('2026-12-16')).not.toBeNull()
    await expect(document.querySelector('aside')).toBeNull()
  },
}

/** AC-7: in the month view a card row opens beside it, and a row in the day popover opens beside the card. */
export const MonthAndDayPopover: Story = {
  loaders: [bootScenario(runningStint, '?view=month')],
  play: async ({ userEvent }) => {
    const card = () => document.querySelector<HTMLElement>('[data-day="2026-12-16"]') as HTMLElement
    const row = card().querySelector<HTMLElement>('[data-item="stint-running"]')
    if (row !== null) {
      await userEvent.click(row)
      await dialog('Draft the onboarding copy')
      await userEvent.keyboard('{Escape}')
      await noDialog()
    }
    await userEvent.click(card().querySelector('[data-more]') as HTMLElement)
    const list = await dialog(/Wednesday 16 December/)
    await userEvent.click(within(list).getByRole('button', { name: /^Stint, Draft the onboarding copy/ }))
    await dialog('Draft the onboarding copy')
    await dialogCount(1)
  },
}
