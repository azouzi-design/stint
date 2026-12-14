import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { IconButton } from './IconButton'
import { CrossLargeIcon, DotGrid1x3HorizontalIcon, Heart2Icon } from './icons'

const meta = {
  title: 'UI/IconButton',
  component: IconButton,
  args: { 'aria-label': 'More', icon: <DotGrid1x3HorizontalIcon />, onClick: fn() },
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

export const Ghost: Story = { args: { variant: 'ghost', 'aria-label': 'Close', icon: <CrossLargeIcon /> } }

export const PressedHeart: Story = {
  args: { 'aria-label': 'Favorite', icon: <Heart2Icon filled />, pressed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
  },
}

export const Large: Story = {
  args: { size: 'lg', shortcut: 'K' },
  play: async ({ canvas, canvasElement }) => {
    // covers: AC-4 (square 40, shortcut exposed but no chip)
    const button = canvas.getByRole('button', { name: 'More' })
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'K')
    await expect(canvasElement.querySelector('kbd')).toBeNull()
    const box = button.getBoundingClientRect()
    await expect([Math.round(box.width), Math.round(box.height)]).toEqual([40, 40])
  },
}

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'More' }))
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}
