import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { LinkField } from './LinkField'
import { ChainLink4Icon, SquareArrowTopRightIcon } from './icons'

const meta = {
  title: 'UI/LinkField',
  component: LinkField,
  args: { href: 'https://luma.com/mwyikykq', icon: <ChainLink4Icon />, openIcon: <SquareArrowTopRightIcon /> },
  decorators: [
    (Story) => (
      <div className="w-popup-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LinkField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole('link', { name: 'Open link' })
    await expect(link).toHaveAttribute('href', 'https://luma.com/mwyikykq')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await userEvent.tab()
    await expect(link).toHaveFocus()
  },
}

export const LongUrl: Story = {
  args: { href: 'https://luma.com/mwyikykq?tk=h9L8Zo&utm_source=calendar&utm_medium=invite&utm_campaign=weekly' },
}

export const UnsafeUrl: Story = {
  args: { href: 'javascript:alert(1)' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('javascript:alert(1)')).toBeVisible()
    await expect(canvas.queryByRole('link')).toBeNull()
  },
}
