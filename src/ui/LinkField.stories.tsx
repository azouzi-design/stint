import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { LinkField } from './LinkField'
import { ChainLink4Icon, SquareArrowTopRightIcon } from './icons'

const meta = {
  title: 'UI/LinkField',
  component: LinkField,
  args: { value: 'https://luma.com/mwyikykq', 'aria-label': 'Link', placeholder: 'Add a link', onChange: fn(), icon: <ChainLink4Icon />, openIcon: <SquareArrowTopRightIcon /> },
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
    await expect(canvas.getByRole('textbox', { name: 'Link' })).toHaveFocus()
    await userEvent.tab()
    await expect(link).toHaveFocus()
  },
}

export const LongUrl: Story = {
  args: { value: 'https://luma.com/mwyikykq?tk=h9L8Zo&utm_source=calendar&utm_medium=invite&utm_campaign=weekly' },
}

export const UnsafeUrl: Story = {
  args: { value: 'javascript:alert(1)' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Link' })).toHaveValue('javascript:alert(1)')
    await expect(canvas.queryByRole('link')).toBeNull()
  },
}

export const Typing: Story = {
  args: { value: '' },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Link' })
    await userEvent.type(input, 'hi ')
    await expect(input).toHaveValue('hi ')
    await expect(args.onChange).toHaveBeenLastCalledWith('hi ')
    await expect(canvas.queryByRole('link')).toBeNull()
  },
}
