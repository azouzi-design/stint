import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { TaskCheckbox } from './TaskCheckbox'

function Toggle({ initial = false }: { readonly initial?: boolean }) {
  const [checked, setChecked] = useState(initial)
  return <TaskCheckbox aria-label="Send the recap" checked={checked} onCheckedChange={setChecked} />
}

const meta = {
  title: 'UI/Task checkbox',
  component: Toggle,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Toggle>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByRole('checkbox', { name: 'Send the recap' })
    await expect(box).not.toBeChecked()
    await userEvent.click(box)
    await expect(box).toBeChecked()
    await userEvent.keyboard(' ')
    await expect(box).not.toBeChecked()
    await userEvent.keyboard('{Enter}')
    await expect(box).not.toBeChecked()
  },
}

export const Done: Story = { args: { initial: true } }
