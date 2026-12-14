import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { MetaChip } from './MetaChip'
import { HourglassIcon, RepeatIcon, SquareCheckIcon } from './icons'

const meta = {
  title: 'UI/MetaChip',
  component: MetaChip,
  args: { icon: <HourglassIcon />, children: '1.33h' },
} satisfies Meta<typeof MetaChip>

export default meta
type Story = StoryObj<typeof meta>

export const Duration: Story = {}

export const Repeat: Story = { args: { icon: <RepeatIcon />, children: 'W' } }

export const TextOnly: Story = { args: { icon: undefined, children: '12%' } }

export const Inverse: Story = {
  args: { tone: 'inverse', children: '1.02/1.33h' },
  decorators: [
    (Story) => (
      <div className="bg-inverse p-12">
        <Story />
      </div>
    ),
  ],
}

export const Row: Story = {
  render: () => (
    <div className="flex w-popup-sm gap-2 rounded-12 bg-project-blue-tint p-4">
      <MetaChip icon={<HourglassIcon />}>1.33h</MetaChip>
      <MetaChip icon={<SquareCheckIcon />}>2/8</MetaChip>
      <MetaChip icon={<RepeatIcon />}>W</MetaChip>
    </div>
  ),
}

export const NeverWraps: Story = {
  args: { children: '1.02/1.33h of focused work' },
  decorators: [
    (Story) => (
      <div className="flex w-36 overflow-hidden">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    // covers: AC-7 (stays one line even when its box is too narrow)
    const chip = canvas.getByText('1.02/1.33h of focused work')
    await expect(Math.round(chip.getBoundingClientRect().height)).toBe(20)
  },
}
