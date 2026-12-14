import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Foundations } from './Foundations'

const meta = {
  title: 'Foundations/Tokens',
  component: Foundations,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Foundations>

export default meta
type Story = StoryObj<typeof meta>

export const Tokens: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('color-project-blue-tint')).toBeVisible()
    await expect(canvas.getByText('shadow-overlay')).toBeVisible()
    await expect(canvas.getByText('radius-16')).toBeVisible()
    await expect(canvas.getByText('container-popup-md')).toBeVisible()
  },
}
