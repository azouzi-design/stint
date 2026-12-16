import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Slider } from './Slider'

function Controlled({ start }: { readonly start: number }) {
  const [value, setValue] = useState(start)
  return (
    <div className="w-220">
      <Slider aria-label="Progress" aria-valuetext={`${value}%`} value={value} onValueChange={setValue} />
    </div>
  )
}

const meta = {
  title: 'UI/Slider',
  component: Controlled,
  args: { start: 62 },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Controlled>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const thumb = canvas.getByRole('slider', { name: 'Progress' })
    await userEvent.tab()
    await expect(thumb).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(thumb).toHaveAttribute('aria-valuetext', '63%')
    await userEvent.keyboard('{End}')
    await expect(thumb).toHaveAttribute('aria-valuenow', '100')
  },
}
