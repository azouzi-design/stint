import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Button } from './Button'
import { PlusIcon } from './stories/placeholder-icons'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Create', onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Outline: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Create' })
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await expect(args.onClick).toHaveBeenCalledTimes(2)
  },
}

export const Muted: Story = { args: { variant: 'muted' } }

export const Ghost: Story = { args: { variant: 'ghost' } }

export const Inverse: Story = {
  args: { variant: 'inverse', children: 'Start a Stint', shortcut: 'S' },
  decorators: [
    (Story) => (
      <div className="bg-muted p-12">
        <Story />
      </div>
    ),
  ],
}

export const WithIconAndShortcut: Story = {
  args: { icon: <PlusIcon />, shortcut: 'C', size: 'lg' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Create/ })).toHaveAttribute('aria-keyshortcuts', 'C')
  },
}

export const CommandShortcut: Story = {
  args: { children: 'Plan', shortcut: '⌘+P' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Plan/ })).toHaveAttribute('aria-keyshortcuts', 'Meta+P')
  },
}

export const Pressed: Story = {
  args: { pressed: true, children: 'Favorite' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
  },
}

export const Disabled: Story = {
  args: { disabled: true },
  decorators: [
    (Story) => (
      <div className="flex gap-8">
        <Story />
        <Button>After</Button>
      </div>
    ),
  ],
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }))
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

export const LongLabel: Story = {
  args: { children: 'A very long label that should truncate instead of wrapping onto two lines' },
  decorators: [
    (Story) => (
      <div className="flex w-popup-sm">
        <Story />
      </div>
    ),
  ],
}

export const AsLink: Story = {
  args: { asChild: true, children: <a href="#plan">Open plan</a> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Open plan' })).toBeVisible()
  },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-12">
      {(['md', 'lg'] as const).map((size) => (
        <div key={size} className="flex items-center gap-8 bg-muted p-12">
          <Button size={size} icon={<PlusIcon />} shortcut="C">Outline</Button>
          <Button size={size} variant="muted">Muted</Button>
          <Button size={size} variant="ghost">Ghost</Button>
          <Button size={size} variant="inverse" shortcut="S">Inverse</Button>
          <Button size={size} pressed>Pressed</Button>
          <Button size={size} disabled>Disabled</Button>
        </div>
      ))}
    </div>
  ),
}
