import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, waitFor, within } from 'storybook/test'
import { CalendarStoryFrame } from '@/app/shell/CalendarStoryFrame'
import { bootScenario, DESKTOP, setViewport } from '@/app/shell/story-helpers'
import { IS_APPLE } from '@/app/shortcuts/platform'
import { busyDay } from '@/data/fixtures/scenarios'
import { WeekGrid } from '@/features/week-grid'
import { ItemContextMenu } from './ItemContextMenu'

const meta = {
  title: 'Features/Item menu',
  component: ItemContextMenu,
  parameters: { layout: 'fullscreen' },
  loaders: [bootScenario(busyDay)],
  args: { onReveal: fn(), children: null },
  render: (args) => (
    <CalendarStoryFrame>
      <ItemContextMenu {...args}>
        <WeekGrid />
      </ItemContextMenu>
    </CalendarStoryFrame>
  ),
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof ItemContextMenu>

export default meta
type Story = StoryObj<typeof meta>

const mod = IS_APPLE ? 'Meta' : 'Control'
const planning = () => document.querySelector<HTMLElement>('[data-item][aria-label^="Event, Planning check in"]')
const count = (prefix: string) => document.querySelectorAll(`[data-item][aria-label^="${prefix}"]`).length

/** Spec 0015 AC-10, AC-11, AC-13: right click an item to copy it, right click empty space to paste a copy there. */
export const CopyAndPasteWithTheMenu: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const item = await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    await userEvent.pointer({ keys: '[MouseRight]', target: item })
    const menu = await screen.findByRole('menu')
    await expect(within(menu).getAllByRole('menuitem').map((row) => row.textContent?.replace(/[⌘⌫]|Ctrl|\+|[A-Z]$/g, '').trim())).toEqual(['Copy', 'Cut', 'Paste', 'Clear'])
    await expect(within(menu).getByRole('menuitem', { name: /^Paste/ })).toHaveAttribute('aria-disabled', 'true')
    await expect(item).toHaveAttribute('aria-current', 'true')
    await userEvent.click(within(menu).getByRole('menuitem', { name: /^Copy/ }))
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    const before = count('Event, Planning check in')
    const column = canvas.getByRole('group', { name: 'Friday 18 December' })
    const box = column.getBoundingClientRect()
    const empty = { clientX: box.left + 40, clientY: box.top + 20 * 88 + 10 }
    await userEvent.pointer({ keys: '[MouseRight]', target: column, coords: empty })
    const emptyMenu = await screen.findByRole('menu')
    await expect(within(emptyMenu).getAllByRole('menuitem')).toHaveLength(1)
    await userEvent.click(within(emptyMenu).getByRole('menuitem', { name: /^Paste/ }))
    await waitFor(() => expect(count('Event, Planning check in')).toBe(before + 1))
    await expect(args.onReveal).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-18', open: false }))
  },
}

/** Spec 0015 AC-15: the clipboard keys act on the focused item, and Backspace clears it. */
export const ClipboardKeys: Story = {
  play: async ({ canvas, userEvent }) => {
    const item = await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    item.focus()
    const before = count('Event, Planning check in')
    await userEvent.keyboard(`{${mod}>}c{/${mod}}`)
    await userEvent.keyboard(`{${mod}>}v{/${mod}}`)
    await waitFor(() => expect(count('Event, Planning check in')).toBe(before + 1))
    await userEvent.keyboard('{Backspace}')
    await waitFor(() => expect(count('Event, Planning check in')).toBe(before))
    await expect(planning()).not.toBeNull()
  },
}

/** Spec 0015 AC-15: with no calendar focus the clipboard keys decline, so the page keeps its own copy. */
export const ClipboardKeysDeclineOutsideTheGrid: Story = {
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    const before = count('Event')
    ;(document.activeElement as HTMLElement | null)?.blur()
    await userEvent.keyboard(`{${mod}>}c{/${mod}}`)
    await userEvent.keyboard(`{${mod}>}v{/${mod}}`)
    await userEvent.keyboard('{Backspace}')
    await expect(count('Event')).toBe(before)
  },
}

/** Spec 0015 AC-15: Shift and the arrows move the focused item, and focus stays on it. */
export const KeyboardMoves: Story = {
  play: async ({ canvas, userEvent }) => {
    const item = await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    item.focus()
    const start = Number(item.dataset.start)
    const length = Number(item.dataset.length)
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    await waitFor(() => expect(planning()).toHaveAttribute('data-start', String(start + 30)))
    await expect(planning()).toHaveFocus()
    await userEvent.keyboard(`{${mod}>}{Shift>}{ArrowDown}{/Shift}{/${mod}}`)
    await waitFor(() => expect(planning()).toHaveAttribute('data-length', String(length + 15)))
  },
}

/** Spec 0015 AC-16: a refusal is spoken in words. */
export const AnnouncesMoves: Story = {
  play: async ({ canvas, userEvent }) => {
    const item = await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    item.focus()
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}')
    await waitFor(() => expect(document.querySelector('[data-announcer]')?.textContent).toMatch(/^Moved to \w+ \d+ December, \d\d:\d\d/))
  },
}

/** Spec 0015 AC-13 (review): a menu opened with Shift+F10 on a focused day pastes the item at its own time. */
export const ShiftF10PasteKeepsItsTime: Story = {
  play: async ({ canvas, userEvent }) => {
    const item = await canvas.findByRole('button', { name: /^Event, Planning check in/ })
    const start = item.dataset.start
    item.focus()
    await userEvent.keyboard(`{${mod}>}c{/${mod}}`)
    const column = canvas.getByRole('group', { name: 'Friday 18 December' })
    column.focus()
    const before = count('Event, Planning check in')
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    const menu = await screen.findByRole('menu')
    await userEvent.click(within(menu).getByRole('menuitem', { name: /^Paste/ }))
    await waitFor(() => expect(count('Event, Planning check in')).toBe(before + 1))
    const pasted = Array.from(document.querySelectorAll<HTMLElement>('[data-item][aria-label^="Event, Planning check in"]')).find(
      (el) => el.closest<HTMLElement>('[data-column]')?.dataset.column === '2026-12-18',
    )
    await expect(pasted).toHaveAttribute('data-start', start ?? '')
  },
}
