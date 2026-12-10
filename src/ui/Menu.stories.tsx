import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import { Button } from './Button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from './Menu'
import { CalendarIcon, CheckIcon, NoteIcon, PlusIcon, StintIcon } from './stories/placeholder-icons'

function CreateMenu({ onCreate }: { readonly onCreate: (type: string) => void }) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button icon={<PlusIcon />} shortcut="C">
          Create
        </Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem icon={<StintIcon />} onSelect={() => onCreate('stint')}>create Stint</MenuItem>
        <MenuItem icon={<CheckIcon />} onSelect={() => onCreate('task')}>create Task</MenuItem>
        <MenuItem icon={<NoteIcon />} onSelect={() => onCreate('note')}>create Note</MenuItem>
        <MenuItem icon={<CalendarIcon />} onSelect={() => onCreate('event')}>create Event</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<CalendarIcon />} shortcut="⌘+P" onSelect={() => onCreate('plan')}>Plan week</MenuItem>
        <MenuItem icon={<CalendarIcon />} disabled>Import</MenuItem>
      </MenuContent>
    </Menu>
  )
}

const meta = {
  title: 'UI/Menu',
  component: CreateMenu,
  args: { onCreate: fn() },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CreateMenu>

export default meta
type Story = StoryObj<typeof meta>

export const CreateMenuFromKeyboard: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const trigger = canvas.getByRole('button', { name: /Create/ })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    const menu = await screen.findByRole('menu')
    await waitFor(() => expect(menu).toBeVisible())
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'create Task' })).toHaveAttribute('data-highlighted'))
    await userEvent.keyboard('{Enter}')
    await expect(args.onCreate).toHaveBeenCalledWith('task')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Create/ }))
    await expect(await screen.findByRole('menuitem', { name: /Plan week/ })).toHaveAttribute('aria-keyshortcuts', 'Meta+P')
    await expect(screen.getByRole('menuitem', { name: 'Import' })).toHaveAttribute('aria-disabled', 'true')
  },
}

export const ClosesOnEscape: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Create/ }))
    await screen.findByRole('menu')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  },
}
