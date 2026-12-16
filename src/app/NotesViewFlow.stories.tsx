import { StrictMode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, screen, waitFor, within } from 'storybook/test'
import { useDataStore } from '@/data/data-store'
import { compactItems, notesArchive, runningStint, type Scenario } from '@/data/fixtures/scenarios'
import { useSessionStore } from '@/data/session-store'
import { STORY_NOW } from '@/data/story-fixture'
import { richTextToPlain } from '@/lib/rich-text'
import { IS_APPLE } from './shortcuts/platform'
import App from './App'
import { bootScenario, DESKTOP, setViewport, storyHistory } from './shell/story-helpers'

// The Notes view in the real app (spec 0014). Today is Wed 16 Dec 2026 at 10:30.
const meta = {
  title: 'App/Notes view',
  component: App,
  parameters: { layout: 'fullscreen' },
  args: { now: STORY_NOW },
  render: (args) => (
    <StrictMode>
      <App {...args} />
    </StrictMode>
  ),
  loaders: [bootScenario(notesArchive, '?panel=notes')],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

const noNotes: Scenario = (now) => {
  const fixture = notesArchive(now)
  return { ...fixture, items: fixture.items.filter((item) => item.type !== 'note') }
}

/** Three notes on three days of this week, and nothing else to list. */
const threeNotes: Scenario = (now) => {
  const fixture = noNotes(now)
  const notes = notesArchive(now).items.filter((item) =>
    ['archive-standup', 'archive-untitled', 'archive-pricing'].includes(item.id),
  )
  return { ...fixture, items: [...fixture.items, ...notes] }
}

// The first load of the lazy view and editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }

/** The default week with a running Stint, plus the older notes. */
const notesWhileRunning: Scenario = (now) => {
  const fixture = runningStint(now)
  const older = notesArchive(now).items.filter((item) => item.id.startsWith('archive-'))
  return { ...fixture, items: [...fixture.items, ...older] }
}

const MOD = IS_APPLE ? 'Meta' : 'Control'
const storedNote = (id: string) => {
  const item = useDataStore.getState().items.find((other) => other.id === id)
  return item?.type === 'note' ? item : undefined
}
const gridItem = (id: string) => document.querySelector<HTMLElement>(`[data-item="${id}"]`) as HTMLElement

const notesDialog = () => screen.findByRole('dialog', { name: 'Notes' }, LOADING)
// Counts, not elements: the story runner copies what `expect` gets, too slow for a DOM node in a retry loop.
const dialogCount = (count: number) =>
  waitFor(() => expect(document.querySelectorAll('[role="dialog"]').length).toBe(count), LOADING)
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-note-row]')]
const row = (id: string) => document.querySelector<HTMLElement>(`[data-note-row="${id}"]`) as HTMLElement
const selectedRow = () => document.querySelector<HTMLElement>('[data-note-row][aria-selected="true"]') as HTMLElement
const rowFocused = (element: () => HTMLElement) => waitFor(() => expect(element()).toHaveFocus(), LOADING)
const titleBox = () => within(screen.getByRole('dialog', { name: 'Notes' })).getByRole('textbox', { name: 'Title' })
const bodyBox = () => within(screen.getByRole('dialog', { name: 'Notes' })).findByRole('textbox', { name: 'Note' }, LOADING)
const column = (date: string) => document.querySelector<HTMLElement>(`[data-column="${date}"]`) as HTMLElement

/** AC-1, AC-2, AC-3, AC-8: the frame at Figma size, the list by month, the first note selected and focused. */
export const NotesView: Story = {
  play: async ({ userEvent }) => {
    const dialog = await notesDialog()
    await rowFocused(selectedRow)
    await expect(selectedRow()).toBe(rows()[0])
    await waitFor(() => expect(dialog.getBoundingClientRect().width).toBeCloseTo((1108 / 14) * 14, 0))
    await expect(Math.round(dialog.getBoundingClientRect().height)).toBe(660)
    const list = within(dialog).getByRole('listbox', { name: 'Notes' })
    const months = within(list)
      .getAllByRole('group')
      .map((group) => document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent)
    await expect(months).toEqual(['Jan 2027', 'Dec 2026', 'Nov 2026', 'Oct 2026', 'Sep 2026'])
    await expect(rows()[0].getBoundingClientRect().height).toBeCloseTo(57, 0)
    await expect(row('archive-untitled')).toHaveTextContent(/^Call the venue/)
    await expect(row('archive-blank')).toHaveTextContent(/^untitled/)
    await expect(within(list).getAllByText(/^Week · /).length).toBeGreaterThan(0)
    await expect(within(list).getAllByText(/^Month · /).length).toBeGreaterThan(0)
    await expect(titleBox()).toHaveValue(rows()[0].querySelector('span')?.textContent ?? '')
    await expect(await bodyBox()).toBeVisible()
    await userEvent.tab()
    await expect(titleBox()).toHaveFocus()
  },
}

/** AC-3, AC-5, AC-6: arrows select across months, Home and End jump, Enter goes to the title and then the body. */
export const SelectWithKeyboard: Story = {
  play: async ({ userEvent }) => {
    await notesDialog()
    await rowFocused(selectedRow)
    const entries = storyHistory().entries().list.length
    await userEvent.keyboard('{ArrowDown}')
    await rowFocused(() => rows()[1])
    await expect(storyHistory().read()).toContain(`note=${rows()[1].dataset.noteRow}`)
    await userEvent.keyboard('{End}')
    await rowFocused(() => rows().at(-1) as HTMLElement)
    await expect(selectedRow()).toBe(rows().at(-1))
    await userEvent.keyboard('{ArrowUp}')
    await rowFocused(() => rows().at(-2) as HTMLElement)
    await userEvent.keyboard('{Home}')
    await rowFocused(() => rows()[0])
    await expect(storyHistory().read()).toBe('?panel=notes')
    await userEvent.click(row('archive-pricing'))
    await expect(storyHistory().read()).toBe('?panel=notes&note=archive-pricing')
    await waitFor(() => expect(titleBox()).toHaveValue('Pricing thoughts'))
    await userEvent.keyboard('{Enter}')
    await expect(titleBox()).toHaveFocus()
    const body = await bodyBox()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(body).toHaveFocus())
    await userEvent.keyboard(' Really.')
    await expect(body).toHaveTextContent('One plan is enough for now. Really.')
    await expect(storyHistory().entries().list.length).toBe(entries)
  },
}

/** AC-11: no notes: both cards say so, `⋯` is off and the dialog holds focus. */
export const NotesViewEmpty: Story = {
  loaders: [bootScenario(noNotes, '?panel=notes')],
  play: async () => {
    const dialog = await notesDialog()
    await expect(await within(dialog).findByText('No notes yet', undefined, LOADING)).toBeVisible()
    await expect(within(dialog).getByText(/Make a note from the calendar/)).toBeVisible()
    await expect(within(dialog).getByRole('button', { name: 'More actions' })).toBeDisabled()
    await waitFor(() => expect(dialog).toHaveFocus())
  },
}

/** AC-3: a long body scrolls inside the detail card while the dialog keeps its size. */
export const NotesViewLongNote: Story = {
  loaders: [bootScenario(notesArchive, '?panel=notes&note=archive-long')],
  play: async () => {
    const dialog = await notesDialog()
    await rowFocused(() => row('archive-long'))
    const card = (await bodyBox()).closest<HTMLElement>('.overflow-y-auto') as HTMLElement
    await waitFor(() => expect(card.scrollHeight).toBeGreaterThan(card.clientHeight))
    await expect(Math.round(dialog.getBoundingClientRect().height)).toBe(660)
  },
}

/** AC-2: a note with no title and no body reads `untitled` and opens with both placeholders. */
export const NotesViewUntitled: Story = {
  loaders: [bootScenario(notesArchive, '?panel=notes&note=archive-blank')],
  play: async () => {
    await notesDialog()
    await rowFocused(() => row('archive-blank'))
    await expect(titleBox()).toHaveValue('')
    await expect(titleBox()).toHaveAttribute('placeholder', 'Name this note')
    await bodyBox()
    await expect(screen.getByText('Write a note')).toBeVisible()
  },
}

/** AC-13: at 768 wide the dialog fits, the list stays 240 and nothing spills. */
export const NotesViewNarrow: Story = {
  beforeEach: async () => {
    await setViewport(768, 700)
  },
  play: async () => {
    const dialog = await notesDialog()
    await rowFocused(selectedRow)
    if (window.innerWidth !== 768) return
    const box = dialog.getBoundingClientRect()
    await expect(Math.round(box.left)).toBe(16)
    await expect(Math.round(box.right)).toBe(752)
    const list = screen.getByRole('listbox').parentElement as HTMLElement
    await expect(Math.round(list.getBoundingClientRect().width)).toBe(240)
    await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth)
    await expect(rows()[0].getBoundingClientRect().height).toBeCloseTo(57, 0)
  },
}

/** AC-1, AC-4, AC-7, AC-9: from the note popup to the view, an edit, and back to the note on the grid. */
export const OpenFromPopup: Story = {
  loaders: [bootScenario(compactItems)],
  play: async ({ userEvent }) => {
    const item = within(column('2026-12-16')).getByRole('button', { name: /Launch ideas/ })
    await userEvent.click(item)
    const popup = await screen.findByRole('dialog', { name: 'Note, Launch ideas' }, LOADING)
    await userEvent.click(within(popup).getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open in Notes' }))
    const dialog = await notesDialog()
    await dialogCount(1)
    await rowFocused(() => row('compact-note'))
    await expect(storyHistory().read()).toBe('?panel=notes&note=compact-note')
    await userEvent.type(titleBox(), ' v2')
    await expect(row('compact-note')).toHaveTextContent(/^Launch ideas v2/)
    await expect(item).toHaveAccessibleName(/Launch ideas v2/)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close Notes' }))
    await dialogCount(0)
    await waitFor(() => expect(item).toHaveFocus())
    await expect(item).toHaveAccessibleName(/Launch ideas v2/)
    await expect(storyHistory().read()).toBe('')
  },
}

/** AC-7: from a note popup on the month day popover: one dialog left, focus on the note's row. */
export const OpenFromMonthAndHistory: Story = {
  loaders: [bootScenario(compactItems, '?view=month')],
  play: async ({ userEvent }) => {
    const history = storyHistory()
    const card = document.querySelector<HTMLElement>('[data-day="2026-12-16"]') as HTMLElement
    await userEvent.click(card.querySelector('[data-more]') as HTMLElement)
    const list = await screen.findByRole('dialog', { name: /16 December/ }, LOADING)
    await userEvent.click(within(list).getByRole('button', { name: /Launch ideas/ }))
    const popup = await screen.findByRole('dialog', { name: 'Note, Launch ideas' }, LOADING)
    await userEvent.click(within(popup).getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open in Notes' }))
    await notesDialog()
    await rowFocused(() => row('compact-note'))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Note, Launch ideas' })).toBeNull())
    await expect(history.read()).toBe('?view=month&panel=notes&note=compact-note')
    await expect(history.entries().list.length).toBe(1)
  },
}

/** AC-7: with the Notes body already loaded, the closing menu does not take focus back from the note's row. */
export const OpenFromPopupAgain: Story = {
  loaders: [bootScenario(compactItems)],
  play: async ({ userEvent }) => {
    const item = within(column('2026-12-16')).getByRole('button', { name: /Launch ideas/ })
    const chooseOpenInNotes = async () => {
      await userEvent.click(item)
      const popup = await screen.findByRole('dialog', { name: 'Note, Launch ideas' }, LOADING)
      await userEvent.click(within(popup).getByRole('button', { name: 'More actions' }))
      const choice = await screen.findByRole('menuitem', { name: 'Open in Notes' })
      await userEvent.click(choice)
      return choice
    }
    await chooseOpenInNotes()
    await userEvent.click(within(await notesDialog()).getByRole('button', { name: 'Close Notes' }))
    await dialogCount(0)
    const choice = await chooseOpenInNotes()
    await rowFocused(() => row('compact-note'))
    // A real mouse leaves the menu row as Notes appears, while the menu is still fading out.
    await expect(choice).toBeInTheDocument()
    await fireEvent.pointerOut(choice, { pointerType: 'mouse', relatedTarget: document.body })
    await waitFor(() => expect(choice).not.toBeInTheDocument())
    await expect(row('compact-note')).toHaveFocus()
  },
}

/** AC-9: opening Notes adds no back step; back closes it and forward opens it on the same note. */
export const BackAndForward: Story = {
  loaders: [bootScenario(compactItems)],
  play: async ({ userEvent }) => {
    const history = storyHistory()
    await userEvent.keyboard('m')
    await waitFor(() => expect(history.read()).toBe('?view=month'))
    const card = document.querySelector<HTMLElement>('[data-day="2026-12-16"]') as HTMLElement
    await userEvent.click(card.querySelector('[data-more]') as HTMLElement)
    const list = await screen.findByRole('dialog', { name: /16 December/ }, LOADING)
    await userEvent.click(within(list).getByRole('button', { name: /Launch ideas/ }))
    const popup = await screen.findByRole('dialog', { name: 'Note, Launch ideas' }, LOADING)
    await userEvent.click(within(popup).getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open in Notes' }))
    await notesDialog()
    await expect(history.entries().list.length).toBe(2)
    history.back()
    await dialogCount(0)
    history.forward()
    await notesDialog()
    await rowFocused(() => row('compact-note'))
  },
}

/** AC-10, AC-11: delete the middle note, then the last in the list, then the only one left. */
export const DeleteThroughTheLast: Story = {
  loaders: [bootScenario(threeNotes, '?panel=notes&note=archive-untitled')],
  play: async ({ userEvent }) => {
    const dialog = await notesDialog()
    await rowFocused(() => row('archive-untitled'))
    const remove = async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'More actions' }))
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete note' }))
    }
    await remove()
    await rowFocused(() => row('archive-pricing'))
    await expect(storyHistory().read()).toBe('?panel=notes&note=archive-pricing')
    await expect(rows().length).toBe(2)
    await remove()
    await rowFocused(() => row('archive-standup'))
    await expect(storyHistory().read()).toBe('?panel=notes')
    await userEvent.click(within(dialog).getByRole('button', { name: 'More actions' }))
    await screen.findByRole('menu')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'More actions' })).toHaveFocus())
    await expect(dialog).toBeVisible()
    await remove()
    await expect(await within(dialog).findByText('No notes yet')).toBeVisible()
    await waitFor(() => expect(dialog).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await dialogCount(0)
    await waitFor(() => expect(document.activeElement?.id).toBe('calendar-main'))
  },
}

/** AC-12: a link to a note that is gone shows the first one and leaves the address by replace. */
export const StaleLink: Story = {
  loaders: [bootScenario(notesArchive, '?panel=notes&note=gone')],
  play: async () => {
    await notesDialog()
    await rowFocused(selectedRow)
    await expect(selectedRow()).toBe(rows()[0])
    await waitFor(() => expect(storyHistory().entries()).toEqual({ list: ['?panel=notes'], index: 0 }))
  },
}

/** AC-6: `Tab` order is `⋯`, close, the selected row, title, body; an input method `Enter` stays in the title. */
export const TabOrder: Story = {
  play: async ({ userEvent }) => {
    const dialog = await notesDialog()
    await rowFocused(selectedRow)
    const body = await bodyBox()
    await userEvent.tab({ shift: true })
    await expect(within(dialog).getByRole('button', { name: 'Close Notes' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(within(dialog).getByRole('button', { name: 'More actions' })).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    await expect(selectedRow()).toHaveFocus()
    await userEvent.tab()
    await expect(titleBox()).toHaveFocus()
    await fireEvent.keyDown(titleBox(), { key: 'Enter', isComposing: true })
    await expect(titleBox()).toHaveFocus()
    await userEvent.tab()
    await expect(body).toHaveFocus()
  },
}

/** AC-8: a link to the last note focuses its row and scrolls the list to it. */
export const LinkToTheLastNote: Story = {
  loaders: [bootScenario(notesArchive, '?panel=notes&note=archive-first')],
  play: async () => {
    await notesDialog()
    await rowFocused(() => row('archive-first'))
    const card = screen.getByRole('listbox').parentElement as HTMLElement
    await expect(card.scrollTop).toBeGreaterThan(0)
    await expect(row('archive-first').getBoundingClientRect().bottom).toBeLessThanOrEqual(card.getBoundingClientRect().bottom)
    await expect(row('archive-first').getBoundingClientRect().top).toBeGreaterThanOrEqual(card.getBoundingClientRect().top)
  },
}

/** AC-2, AC-4: a cleared title shows the body in the row, a cleared body reads `untitled` and saves as empty. */
export const ClearTitleAndBody: Story = {
  loaders: [bootScenario(notesArchive, '?panel=notes&note=archive-pricing')],
  play: async ({ userEvent }) => {
    await notesDialog()
    await rowFocused(() => row('archive-pricing'))
    await userEvent.clear(titleBox())
    await expect(row('archive-pricing')).toHaveTextContent(/^One plan is enough for now\./)
    await userEvent.type(titleBox(), '  ')
    await expect(storedNote('archive-pricing')?.title).toBe('  ')
    await expect(row('archive-pricing')).toHaveTextContent(/^One plan is enough/)
    const body = await bodyBox()
    await userEvent.click(body)
    await userEvent.keyboard(`{${MOD}>}a{/${MOD}}{Backspace}`)
    await waitFor(() => expect(row('archive-pricing')).toHaveTextContent(/^untitled/))
    await expect(richTextToPlain(storedNote('archive-pricing')?.body ?? { type: 'doc' })).toBe('')
  },
}

/** AC-4, AC-9: the month card shows the edit, and the veil closes back to the note Notes opened on, not the last one selected. */
export const VeilReturnsFocusToTheOpenedNote: Story = {
  loaders: [bootScenario(notesArchive, '?view=month&panel=notes&note=archive-standup')],
  play: async ({ userEvent }) => {
    const dialog = await notesDialog()
    await rowFocused(() => row('archive-standup'))
    await userEvent.type(titleBox(), ' v2')
    await userEvent.click(row('archive-pricing'))
    await waitFor(() => expect(titleBox()).toHaveValue('Pricing thoughts'))
    // Behind a modal dialog the veil takes no pointer events of its own, so a real click there lands on what is under the pointer.
    await expect(dialog.getBoundingClientRect().left).toBeGreaterThan(5)
    const outside = document.elementFromPoint(5, 5) as Element
    await fireEvent.pointerDown(outside, { button: 0, pointerType: 'mouse' })
    await fireEvent.pointerUp(outside, { button: 0, pointerType: 'mouse' })
    await fireEvent.click(outside)
    await dialogCount(0)
    await expect(storyHistory().read()).toBe('?view=month')
    await waitFor(() => expect(gridItem('archive-standup')).toHaveFocus())
    await expect(gridItem('archive-standup')).toHaveAccessibleName(/Standup follow ups v2/)
  },
}

/** AC-9: app keys stay quiet behind the dialog, while the Stint bar's pause keys still work. */
export const AppKeysStayQuiet: Story = {
  loaders: [bootScenario(notesWhileRunning, '?panel=notes')],
  play: async ({ userEvent }) => {
    await notesDialog()
    await rowFocused(selectedRow)
    await userEvent.keyboard('swmk')
    await expect(storyHistory().read()).toBe('?panel=notes')
    await expect(selectedRow()).toHaveFocus()
    await expect(useSessionStore.getState().clock).toMatchObject({ stintId: 'stint-running' })
    const status = () => {
      const item = useDataStore.getState().items.find((other) => other.id === 'stint-running')
      return item?.type === 'stint' ? item.status : undefined
    }
    await expect(status()).toBe('running')
    await userEvent.keyboard(`{${MOD}>}p{/${MOD}}`)
    await waitFor(() => expect(status()).toBe('paused'))
    await expect(screen.getByRole('dialog', { name: 'Notes' })).toBeVisible()
  },
}
