import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { findEvent, loadFixture, type EventItem } from '@/data'
import { runningStint } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import { richText } from '@/lib/rich-text'
import { cn } from '@/lib/utils'
import { ItemPopup } from './ItemPopup'

const BASE: EventItem = {
  type: 'event',
  id: 'story-event',
  order: 900_000,
  projectId: 'proj-product',
  placement: { kind: 'day', date: '2026-12-16' },
  title: 'Everyaisle weekly',
  startMin: 670,
  endMin: 730,
  link: 'https://example.com/call/everyaisle',
  notes: richText('Walk through the open questions.'),
  repeat: null,
}

/** Loads the default week plus one event built for the story. */
const withEvent = (patch: Partial<EventItem> = {}) => () => {
  const fixture = runningStint(STORY_NOW)
  loadFixture({ ...fixture, items: [...fixture.items, { ...BASE, ...patch }] }, STORY_NOW)
}

function Harness({ place = 'top' }: { readonly place?: 'top' | 'right' | 'bottom' }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(true)
  return (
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
        data-item={BASE.id}
        onClick={() => setOpen(true)}
        className="h-20 w-120 rounded-4 bg-muted text-12"
      >
        Anchor
      </button>
      {anchor !== null && (
        <ItemPopup
          target={{ id: BASE.id, date: '2026-12-16', getAnchor: () => anchor, focusTitle: 0 }}
          open={open}
          onClose={() => setOpen(false)}
          onRetarget={() => {}}
          returnFocus={() => anchor}
        />
      )}
    </div>
  )
}

const meta = {
  title: 'Item popup/Event',
  component: Harness,
  parameters: { layout: 'fullscreen' },
  loaders: [withEvent()],
} satisfies Meta<typeof Harness>

export default meta
type Story = StoryObj<typeof meta>

const dialog = () => screen.findByRole('dialog')
const control = async (role: string, name: string | RegExp) => within(await dialog()).findByRole(role, { name }, { timeout: 10_000 })
const stored = () => findEvent(BASE.id)

/** AC-2, AC-3, AC-4, AC-13: the frame, the focused title, live saving and the tab order. */
export const WithLink: Story = {
  play: async ({ userEvent }) => {
    const title = await control('textbox', 'Title')
    await waitFor(() => expect(title).toHaveFocus())
    await expect((title as HTMLInputElement).selectionStart).toBe(BASE.title.length)
    await userEvent.type(title, ' sync')
    await expect(stored()?.title).toBe('Everyaisle weekly sync')
    await expect(await dialog()).toHaveAccessibleName('Everyaisle weekly sync')
    await control('textbox', 'Notes')
    const order: readonly [string, string | RegExp][] = [
      ['button', /^Project: Product/],
      ['button', 'More actions'],
      ['button', 'Close'],
      ['textbox', 'Link'],
      ['link', 'Open link'],
      ['textbox', 'Notes'],
      ['button', 'Length: 1h'],
      ['button', 'Repeat: off'],
      ['combobox', 'Start'],
      ['combobox', 'End'],
    ]
    for (const [role, name] of order) {
      await userEvent.tab()
      await expect(await control(role, name)).toHaveFocus()
    }
  },
}

export const NoLink: Story = {
  loaders: [withEvent({ link: null, notes: null, title: '', projectId: null })],
  play: async ({ userEvent }) => {
    await expect(await dialog()).toHaveAccessibleName('untitled')
    await expect(within(await dialog()).queryByRole('link')).toBeNull()
    await userEvent.type(await control('textbox', 'Link'), 'example.com')
    await expect(within(await dialog()).queryByRole('link')).toBeNull()
    await expect(stored()?.link).toBe('example.com')
    await userEvent.clear(await control('textbox', 'Link'))
    await expect(stored()?.link).toBeNull()
  },
}

export const UnsafeLink: Story = {
  loaders: [withEvent({ link: 'javascript:alert(1)' })],
  play: async () => {
    await expect(await control('textbox', 'Link')).toHaveValue('javascript:alert(1)')
    await expect(within(await dialog()).queryByRole('link')).toBeNull()
  },
}

export const LongNotes: Story = {
  loaders: [withEvent({ notes: richText(...Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of the notes.`)) })],
  play: async () => {
    await control('textbox', 'Notes')
    const rect = (await dialog()).getBoundingClientRect()
    await expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight)
  },
}

/** AC-2: both times read in full, however wide the length and repeat controls get. */
const timesFit: Story['play'] = async () => {
  await document.fonts.ready
  for (const name of ['Start', 'End']) {
    const time = (await control('combobox', name)).querySelector<HTMLElement>('.truncate')!
    await expect(time.scrollWidth).toBeLessThanOrEqual(time.clientWidth)
  }
}

export const WeeklyRow: Story = { loaders: [withEvent({ repeat: 'weekly' })], play: timesFit }

export const HalfHourRow: Story = { loaders: [withEvent({ repeat: 'daily', endMin: 760 })], play: timesFit }

export const WidestRow: Story = {
  loaders: [withEvent({ repeat: 'monthly', startMin: 0, endMin: 1425 })],
  play: timesFit,
}

/** AC-6 to AC-9: length, repeat, start and end. */
export const Repeating: Story = {
  loaders: [withEvent({ repeat: 'weekly' })],
  play: async ({ userEvent }) => {
    await userEvent.click(await control('button', 'Repeat: weekly'))
    await expect(await screen.findByRole('menuitemradio', { name: 'Weekly' })).toBeChecked()
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Daily' }))
    await expect(stored()?.repeat).toBe('daily')

    await userEvent.click(await control('button', 'Length: 1h'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: '1.5h' }))
    await expect(stored()).toMatchObject({ startMin: 670, endMin: 760 })

    await userEvent.click(await control('combobox', 'Start'))
    await userEvent.click(await screen.findByRole('option', { name: '12:00' }))
    await expect(stored()).toMatchObject({ startMin: 720, endMin: 810 })

    await userEvent.click(await control('combobox', 'End'))
    await userEvent.click(await screen.findByRole('option', { name: '24:00 · 12h' }))
    await expect(stored()).toMatchObject({ startMin: 720, endMin: 1440 })
    await expect(await control('combobox', 'End')).toHaveTextContent(/^24:00$/)

    // Escape in an open list closes only the list.
    await userEvent.click(await control('combobox', 'End'))
    await screen.findByRole('listbox')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    await expect(await dialog()).toBeVisible()
  },
}

/** AC-10: the heart on a deleted project, then another project, then none. */
export const DeletedProject: Story = {
  loaders: [withEvent({ projectId: 'proj-archive' })],
  play: async ({ userEvent }) => {
    await userEvent.click(await control('button', 'Project: ~deleted-Old pilot'))
    const deleted = await screen.findByRole('menuitemradio', { name: '~deleted-Old pilot' })
    await expect(deleted).toBeChecked()
    await expect(deleted).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Research' }))
    await expect(stored()?.projectId).toBe('proj-research')
    await userEvent.click(await control('button', 'Project: Research'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'No project' }))
    await expect(stored()?.projectId).toBeNull()
    await expect(await control('button', 'Add to a project')).toBeVisible()
  },
}

const staysOnScreen = async () => {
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
