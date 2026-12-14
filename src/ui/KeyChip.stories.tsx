import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { KeyChip } from './KeyChip'

const meta = {
  title: 'UI/KeyChip',
  component: KeyChip,
  args: { keys: 'C', tone: 'light' },
} satisfies Meta<typeof KeyChip>

export default meta
type Story = StoryObj<typeof meta>

export const Light: Story = {
  play: async ({ canvasElement }) => {
    const chip = canvasElement.querySelector('kbd')
    await expect(chip).toHaveAttribute('aria-hidden', 'true')
    await expect(chip).toHaveTextContent('C')
  },
}

export const LongShortcut: Story = { args: { keys: '⌘+P' } }

export const Dark: Story = {
  args: { tone: 'dark', keys: 'S' },
  decorators: [
    (Story) => (
      <div className="bg-inverse p-12">
        <Story />
      </div>
    ),
  ],
}
