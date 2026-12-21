import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import { useState } from 'react'
import { Button } from './Button'
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from './Menu'
import { Calendar1Icon, Checkmark1Icon, PlusLargeIcon, SquareCheckIcon, TextEditIcon } from './icons'
import { StintMark } from './StintMark'

function CreateMenu({ onCreate }: { readonly onCreate: (type: string) => void }) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button icon={<PlusLargeIcon />} shortcut="C">
          Create
        </Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem icon={<StintMark />} onSelect={() => onCreate('stint')}>create Stint</MenuItem>
        <MenuItem icon={<SquareCheckIcon />} onSelect={() => onCreate('task')}>create Task</MenuItem>
        <MenuItem icon={<TextEditIcon />} onSelect={() => onCreate('note')}>create Note</MenuItem>
        <MenuItem icon={<Calendar1Icon />} onSelect={() => onCreate('event')}>create Event</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<Calendar1Icon />} shortcut="⌘+P" onSelect={() => onCreate('plan')}>Plan week</MenuItem>
        <MenuItem icon={<Calendar1Icon />} disabled>Import</MenuItem>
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

export const TypeaheadJumpsToAnItem: Story = {
  play: async ({ canvas, userEvent }) => {
    // covers: AC-8 (typeahead)
    await userEvent.click(canvas.getByRole('button', { name: /Create/ }))
    await screen.findByRole('menu')
    await userEvent.keyboard('p')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: /Plan week/ })).toHaveAttribute('data-highlighted'))
  },
}

export const DisabledItemIsSkipped: Story = {
  play: async ({ canvas, userEvent, args }) => {
    // covers: AC-8 (disabled item)
    await userEvent.click(canvas.getByRole('button', { name: /Create/ }))
    await screen.findByRole('menu')
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: /Plan week/ })).toHaveAttribute('data-highlighted'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Import' }))
    await expect(args.onCreate).not.toHaveBeenCalled()
    await expect(screen.getByRole('menu')).toBeInTheDocument()
  },
}

function RemindMenu() {
  const [remind, setRemind] = useState(false)
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button>More</Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuCheckboxItem checkIcon={<Checkmark1Icon />} checked={remind} onCheckedChange={setRemind}>
          Remind me
        </MenuCheckboxItem>
      </MenuContent>
    </Menu>
  )
}

export const CheckboxRow: Story = {
  render: () => <RemindMenu />,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'More' })
    await userEvent.click(trigger)
    const row = await screen.findByRole('menuitemcheckbox', { name: 'Remind me' })
    await expect(row).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(row)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await userEvent.click(trigger)
    await expect(await screen.findByRole('menuitemcheckbox', { name: 'Remind me' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{Escape}')
  },
}
