import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { IconButton } from './IconButton'
import { CloseIcon, DotsIcon, HeartIcon } from './stories/placeholder-icons'

const meta = {
  title: 'UI/IconButton',
  component: IconButton,
  args: { 'aria-label': 'More', icon: <DotsIcon />, onClick: fn() },
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

export const Outline: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'More' })
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}

export const Ghost: Story = { args: { variant: 'ghost', 'aria-label': 'Close', icon: <CloseIcon /> } }

export const PressedHeart: Story = {
  args: { 'aria-label': 'Favorite', icon: <HeartIcon />, pressed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
  },
}

export const Large: Story = { args: { size: 'lg', shortcut: 'K' } }

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'More' }))
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}
