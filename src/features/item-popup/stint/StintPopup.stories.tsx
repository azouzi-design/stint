import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { NowProvider } from '@/app/clock'
import { findStint, loadFixture } from '@/data'
import { pausedStint, runningStint, stintDetails, type Scenario } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import { cn } from '@/lib/utils'
import { ItemPopup } from '../ItemPopup'

type Args = {
  readonly id: string
  readonly place?: 'top' | 'right' | 'bottom'
}

function Harness({ id, place = 'top' }: Args) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(true)
  return (
    <NowProvider now={STORY_NOW}>
      <div
        className={cn(
          'flex h-screen w-full p-16',
          place === 'right' && 'justify-end',
          place === 'bottom' && 'items-end',
          place !== 'bottom' && 'items-start',
        )}
      >
        <button
          ref={setAnchor}
          type="button"
          data-item={id}
          onClick={() => setOpen(true)}
          className="h-20 w-120 rounded-4 bg-muted text-12"
        >
          Anchor
        </button>
        {anchor !== null && (
          <ItemPopup
            target={{ id, date: '2026-12-16', getAnchor: () => anchor, focusTitle: 0 }}
            open={open}
            onClose={() => setOpen(false)}
            onRetarget={() => {}}
            returnFocus={() => anchor}
          />
        )}
      </div>
    </NowProvider>
  )
}

const load = (scenario: Scenario) => () => loadFixture(scenario(STORY_NOW), STORY_NOW)

const meta = {
  title: 'Item popup/Stint',
  component: Harness,
  parameters: { layout: 'fullscreen' },
  args: { id: 'stint-done-tasks' },
  loaders: [load(runningStint)],
} satisfies Meta<typeof Harness>

export default meta
type Story = StoryObj<typeof meta>

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }
const dialog = () => screen.findByRole('dialog', undefined, LOADING)
const control = async (role: string, name: string | RegExp) =>
  within(await dialog()).findByRole(role, { name }, LOADING)
const fields = async () => within(await dialog()).getAllByRole('textbox', { name: 'Task' }) as HTMLInputElement[]
const taskTexts = async () => (await fields()).map((field) => field.value)
const settled = async () => {
  const title = await control('textbox', 'Title')
  await control('textbox', 'Notes')
  await waitFor(() => expect(title).toHaveFocus())
  return title as HTMLInputElement
}

/** AC-8 to AC-11, AC-13, AC-16: the frame, the tab order, renaming, checking, adding and the facts. */
export const FinishedWithTasks: Story = {
  play: async ({ userEvent }) => {
    const title = await settled()
    const popup = await dialog()
    await expect(popup).toHaveAccessibleName('Write the research brief')
    await expect(title.selectionStart).toBe(title.value.length)
    await expect(popup).toHaveTextContent('Focused 47m')
    await expect(popup).toHaveTextContent('3 of 3 tasks done')
    await expect(popup).toHaveTextContent('09:00 to 09:50')
    await expect(popup.getBoundingClientRect().width).toBe(360)

    const order: readonly [string, string | RegExp][] = [
      ['button', 'Project: Research'],
      ['button', 'More actions'],
      ['button', 'Close'],
      ['checkbox', 'Collect the interview quotes'],
    ]
    for (const [role, name] of order) {
      await userEvent.tab()
      await expect(await control(role, name)).toHaveFocus()
    }
    await userEvent.keyboard(' ')
    await expect(await control('checkbox', 'Collect the interview quotes')).not.toBeChecked()
    await expect(popup).toHaveTextContent('2 of 3 tasks done')
    for (const [index, name] of ['Collect the interview quotes', 'Group them by theme', 'Write the summary'].entries()) {
      if (index > 0) {
        await userEvent.tab()
        await expect(await control('checkbox', name)).toHaveFocus()
      }
      await userEvent.tab()
      await expect((await fields())[index]).toHaveFocus()
    }
    await userEvent.tab()
    await expect(await control('textbox', 'Add a task')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(await fields()).toHaveLength(3)
    await userEvent.keyboard('  Send it  {Enter}')
    await expect((await taskTexts()).at(-1)).toBe('Send it')
    await expect(await control('textbox', 'Add a task')).toHaveFocus()
    await expect(await control('textbox', 'Add a task')).toHaveValue('')
    await expect(popup).toHaveTextContent('2 of 4 tasks done')
    await userEvent.tab()
    await expect(await control('textbox', 'Notes')).toHaveFocus()

    await userEvent.clear(title)
    await expect(findStint('stint-done-tasks')?.title).toBeNull()
    await expect(popup).toHaveAccessibleName('untitled')
    await expect(title).toHaveAttribute('placeholder', 'Name this Stint')
    await expect(title).toHaveAttribute('maxlength', '80')
  },
}

/** AC-10: a cleared task goes when focus leaves its line, not when it moves to its own checkbox; `Enter` moves down. */
export const RemovingByClearing: Story = {
  play: async ({ userEvent }) => {
    await settled()
    const [first, second] = await fields()
    await userEvent.clear(first)
    await userEvent.tab({ shift: true })
    await expect(document.activeElement).toHaveAttribute('role', 'checkbox')
    await expect(await fields()).toHaveLength(3)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await expect(second).toHaveFocus()
    await waitFor(async () => expect(await taskTexts()).toEqual(['Group them by theme', 'Write the summary']))
    await userEvent.keyboard('{Enter}{Enter}')
    await expect(await control('textbox', 'Add a task')).toHaveFocus()
    // Left in the add line, then focus moves away: added.
    await userEvent.keyboard('Left behind')
    await userEvent.click(await control('textbox', 'Title'))
    await expect((await taskTexts()).at(-1)).toBe('Left behind')
  },
}

/** AC-10: clicking a cleared task's own checkbox keeps its line; it goes once focus leaves the line. */
export const ClearedLineStaysOnItsCheckbox: Story = {
  play: async ({ userEvent }) => {
    const title = await settled()
    const [first] = await fields()
    await userEvent.clear(first)
    await userEvent.click(within(await dialog()).getAllByRole('checkbox')[0])
    await expect(await fields()).toHaveLength(3)
    await userEvent.click(title)
    await expect(await taskTexts()).toEqual(['Group them by theme', 'Write the summary'])
  },
}

/** AC-10: a done task is struck through, an open one is not. */
export const DoneTaskStruckThrough: Story = {
  play: async ({ userEvent }) => {
    await settled()
    const line = async () => getComputedStyle((await fields())[0]).textDecorationLine
    await expect(await line()).toBe('line-through')
    await userEvent.click(await control('checkbox', 'Collect the interview quotes'))
    await expect(await line()).toBe('none')
  },
}

export const NoTasks: Story = {
  args: { id: 'stint-done-2' },
  play: async () => {
    await settled()
    const popup = await dialog()
    await expect(popup).toHaveAccessibleName('untitled')
    await expect(within(popup).queryAllByRole('checkbox')).toHaveLength(0)
    await expect(popup).toHaveTextContent('0 of 0 tasks done')
    await expect(await control('textbox', 'Add a task')).toBeVisible()
  },
}

const liveStory = async (userEvent: Parameters<NonNullable<Story['play']>>[0]['userEvent'], focused: string) => {
  await settled()
  const popup = await dialog()
  await expect(popup).toHaveTextContent(`Focused ${focused}`)
  await expect(popup).toHaveTextContent('1 of 3 tasks done')
  await expect(popup).toHaveTextContent('from 10:05')
  await expect(popup).toHaveTextContent('10:05 - now')
  await userEvent.click(await control('button', 'More actions'))
  const remove = await screen.findByRole('menuitem', { name: 'Delete Stint' })
  await expect(remove).toHaveAttribute('aria-disabled', 'true')
}

export const Running: Story = {
  args: { id: 'stint-running' },
  play: ({ userEvent }) => liveStory(userEvent, '25m of 50m'),
}

export const Paused: Story = {
  args: { id: 'stint-running' },
  loaders: [load(pausedStint)],
  play: ({ userEvent }) => liveStory(userEvent, '22m of 50m'),
}

/** AC-11: eight tasks show, the rest scroll, and a new one keeps the add line in view. */
export const LongTaskList: Story = {
  loaders: [load(stintDetails)],
  play: async ({ userEvent }) => {
    await settled()
    const list = await control('list', 'Tasks')
    await expect(await fields()).toHaveLength(12)
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight)
    // The layout height: the popup may still be scaling in, which a screen rectangle would pick up.
    await expect(list.offsetHeight).toBe(290)
    const add = await control('textbox', 'Add a task')
    await userEvent.type(add, 'One more{Enter}')
    await expect(await fields()).toHaveLength(13)
    await waitFor(() =>
      expect(add.getBoundingClientRect().bottom).toBeLessThanOrEqual(list.getBoundingClientRect().bottom),
    )
  },
}

export const DeletedProject: Story = {
  args: { id: 'stint-done-3' },
  loaders: [load(stintDetails)],
  play: async ({ userEvent }) => {
    await settled()
    await userEvent.click(await control('button', 'Project: ~deleted-Old pilot'))
    const deleted = await screen.findByRole('menuitemradio', { name: '~deleted-Old pilot' })
    await expect(deleted).toBeChecked()
    await expect(deleted).toHaveAttribute('aria-disabled', 'true')
  },
}

const staysOnScreen = async () => {
  await settled()
  await waitFor(async () => {
    const rect = (await dialog()).getBoundingClientRect()
    await expect(rect.left).toBeGreaterThanOrEqual(0)
    await expect(rect.top).toBeGreaterThanOrEqual(0)
    await expect(rect.right).toBeLessThanOrEqual(window.innerWidth)
    await expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight)
  })
}

export const NearRightEdge: Story = { args: { place: 'right' }, play: staysOnScreen }

export const NearBottomEdge: Story = { args: { place: 'bottom' }, play: staysOnScreen }
