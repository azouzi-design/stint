import { StrictMode, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { NowProvider } from '@/app/clock'
import { loadFixture, updateReminder, updateTask } from '@/data'
import { compactItems } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import { cn } from '@/lib/utils'
import { ItemPopup } from './ItemPopup'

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

/** The fixtures, then whatever one story changes in them. */
const load =
  (change: () => void = () => {}) =>
  () => {
    loadFixture(compactItems(STORY_NOW), STORY_NOW)
    change()
  }

const meta = {
  title: 'Item popup/Compact items',
  component: Harness,
  parameters: { layout: 'fullscreen' },
  args: { id: 'compact-task' },
  render: (args) => (
    <StrictMode>
      <Harness {...args} />
    </StrictMode>
  ),
  loaders: [load()],
} satisfies Meta<typeof Harness>

export default meta
type Story = StoryObj<typeof meta>

// The first load of the lazy notes editor can take longer than the default wait.
const LOADING = { timeout: 10_000 }
const dialog = () => screen.findByRole('dialog', undefined, LOADING)
const control = async (role: string, name: string | RegExp) =>
  within(await dialog()).findByRole(role, { name }, LOADING)
const focused = async (role: string, name: string) => {
  const element = await control(role, name)
  await waitFor(() => expect(element).toHaveFocus())
  return element
}
const widthOf = async () => (await dialog()).getBoundingClientRect().width
/** Presses `Tab` once for each control, checking focus lands on them in this order. */
async function tabsThrough(userEvent: { tab: () => Promise<void> }, ...controls: readonly HTMLElement[]) {
  for (const element of controls) {
    await userEvent.tab()
    await expect(element).toHaveFocus()
  }
}

/** AC-9, AC-18: one line with its checkbox, the text focused with the caret at the end. */
export const TaskPopup: Story = {
  loaders: [load(() => updateTask('compact-task', { done: false }))],
  play: async ({ userEvent }) => {
    const text = (await focused('textbox', 'Task')) as HTMLInputElement
    await expect(await dialog()).toHaveAccessibleName('Task, Water the plants')
    await expect(text.selectionStart).toBe(text.value.length)
    await expect(text).toHaveAttribute('maxlength', '200')
    await waitFor(async () => expect(await widthOf()).toBe(360))
    const box = await control('checkbox', 'Done')
    await userEvent.tab({ shift: true })
    await expect(box).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(box).toHaveAttribute('aria-checked', 'true')
  },
}

export const TaskPopupDone: Story = {
  play: async () => {
    await expect(await control('checkbox', 'Done')).toHaveAttribute('aria-checked', 'true')
  },
}

/** AC-10, AC-12, AC-18: checkbox, title, menu, close and the repeat, in that order. */
export const RoutinePopup: Story = {
  args: { id: 'rule-stretch:2026-12-16' },
  play: async ({ userEvent }) => {
    const title = await focused('textbox', 'Routine')
    await expect(await dialog()).toHaveAccessibleName('Routine, Morning stretch')
    await waitFor(async () => expect(await widthOf()).toBe(280))
    const box = await control('checkbox', 'Done')
    await userEvent.tab({ shift: true })
    await expect(box).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(box).toHaveAttribute('aria-checked', 'true')
    await tabsThrough(
      userEvent,
      title,
      await control('button', 'More actions'),
      await control('button', 'Close'),
      await control('radio', 'Daily'),
    )
    await userEvent.click(await control('button', 'More actions'))
    const remind = await screen.findByRole('menuitemcheckbox', { name: 'Remind me' })
    await expect(remind).toHaveAttribute('aria-checked', 'false')
    await expect(remind).toHaveTextContent('Remind me')
    await expect(screen.getAllByRole('menuitem').map((row) => row.textContent)).toEqual([
      'Stop repeating',
      'Remove this day',
    ])
    await userEvent.keyboard('{Escape}')
  },
}

/** AC-13, AC-14: the slider by keyboard; 100 finishes it and the icon follows. */
export const ProcessPopup: Story = {
  args: { id: 'proc-learn' },
  play: async ({ userEvent }) => {
    const title = await focused('textbox', 'Process')
    await waitFor(async () => expect(await widthOf()).toBe(280))
    const slider = await control('slider', 'Progress')
    await tabsThrough(userEvent, await control('button', 'More actions'), await control('button', 'Close'), slider)
    await expect(title).toBeVisible()
    await expect(slider).toHaveAttribute('aria-valuetext', '40%')
    await userEvent.keyboard('{ArrowRight}')
    await expect(slider).toHaveAttribute('aria-valuetext', '41%')
    await userEvent.keyboard('{PageUp}')
    await expect(slider).toHaveAttribute('aria-valuetext', '51%')
    await userEvent.keyboard('{PageDown}{ArrowLeft}')
    await expect(slider).toHaveAttribute('aria-valuetext', '40%')
    await userEvent.keyboard('{Home}')
    await expect(slider).toHaveAttribute('aria-valuetext', '0%')
    await userEvent.keyboard('{End}')
    await expect(slider).toHaveAttribute('aria-valuetext', '100%')
  },
}

export const ProcessPopupDone: Story = {
  args: { id: 'compact-process' },
  play: async () => {
    await expect(await control('slider', 'Progress')).toHaveAttribute('aria-valuetext', '100%')
  },
}

/** AC-15, AC-18: the message focused, then the time every 15 minutes. */
export const ReminderPopup: Story = {
  args: { id: 'compact-reminder' },
  loaders: [load(() => updateReminder('compact-reminder', { text: 'Call the bank' }))],
  play: async ({ userEvent }) => {
    const message = (await focused('textbox', 'Message')) as HTMLTextAreaElement
    await expect(await dialog()).toHaveAccessibleName('Reminder, Call the bank')
    await expect(message.selectionStart).toBe(message.value.length)
    const time = await control('combobox', 'Time')
    await tabsThrough(userEvent, time)
    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await expect(await control('button', 'Close')).toHaveFocus()
    await userEvent.click(time)
    await userEvent.click(await screen.findByRole('option', { name: '15:00' }))
    await expect(time).toHaveTextContent('15:00')
  },
}

export const ReminderPopupBlank: Story = {
  args: { id: 'compact-reminder' },
  play: async () => {
    await expect(await dialog()).toHaveAccessibleName('Reminder, 14:30')
    await expect(await control('textbox', 'Message')).toHaveAttribute('placeholder', 'Reminder message (optional)')
  },
}

/** AC-16, AC-18: title, heart, menu, close, then the body. */
export const NotePopup: Story = {
  args: { id: 'compact-note' },
  play: async ({ userEvent }) => {
    await focused('textbox', 'Title')
    await waitFor(async () => expect(await widthOf()).toBe(360))
    const body = await control('textbox', 'Note')
    await expect(body).toHaveTextContent('Start with the calendar.')
    await tabsThrough(
      userEvent,
      await control('button', /^Project/),
      await control('button', 'More actions'),
      await control('button', 'Close'),
      body,
    )
  },
}

const inside = async () => {
  await waitFor(async () => {
    const box = (await dialog()).getBoundingClientRect()
    await expect(box.right).toBeLessThanOrEqual(window.innerWidth)
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight)
    await expect(box.left).toBeGreaterThanOrEqual(0)
  })
}

export const NearRightEdge: Story = { args: { id: 'compact-reminder', place: 'right' }, play: inside }

export const NearBottomEdge: Story = { args: { id: 'compact-note', place: 'bottom' }, play: inside }

/** AC-15: a time off the 15 minute steps is still in the list, in its place. */
export const ReminderOffGridTime: Story = {
  args: { id: 'compact-reminder' },
  loaders: [load(() => updateReminder('compact-reminder', { startMin: 877 }))],
  play: async ({ userEvent }) => {
    const time = await control('combobox', 'Time')
    await expect(time).toHaveTextContent('14:37')
    await userEvent.click(time)
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent)
    await expect(options.slice(options.indexOf('14:30'), options.indexOf('14:30') + 3)).toEqual(['14:30', '14:37', '14:45'])
    await userEvent.keyboard('{Escape}')
  },
}
