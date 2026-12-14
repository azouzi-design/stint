import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Calendar1Icon } from '../icons/Calendar1Icon'
import { SquarePlaceholderIcon } from '../icons/SquarePlaceholderIcon'
import { TextEditIcon } from '../icons/TextEditIcon'
import { CalendarBlock, CalendarRow } from './CalendarItem'

const meta = {
  title: 'UI/Calendar item',
  component: CalendarBlock,
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="flex w-220 flex-col gap-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CalendarBlock>

export default meta
type Story = StoryObj<typeof meta>

const frame = (height: number, child: React.ReactNode) => <div style={{ height: height / 14 + 'rem' }}>{child}</div>

export const Block: Story = {
  args: { icon: <Calendar1Icon size={14} />, title: 'Kickoff call', tint: 'blue' },
  render: (args) => frame(88, <CalendarBlock {...args} />),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Kickoff call' })).toBeVisible()
  },
}

export const BlockSelected: Story = {
  args: { icon: <Calendar1Icon size={14} />, title: 'Kickoff call', tint: 'green', selected: true },
  render: (args) => frame(88, <CalendarBlock {...args} />),
}

export const Untitled: Story = {
  args: { icon: <Calendar1Icon size={14} />, title: '', isUntitled: true, tint: 'muted' },
  render: (args) => frame(40, <CalendarBlock {...args} />),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('untitled')).toBeVisible()
  },
}

export const Row: Story = {
  args: {
    icon: <SquarePlaceholderIcon size={14} />,
    title: 'A very long task title that must be cut with an ellipsis',
    tint: 'violet',
  },
  render: (args) => frame(20, <CalendarRow {...args} />),
}

export const Note: Story = {
  args: { icon: <TextEditIcon size={14} />, title: 'Retro notes', tint: 'yellow' },
  render: (args) =>
    frame(40, <CalendarRow {...args} bodyLine="What went well: the handoff was calm and the agenda was short." />),
}
