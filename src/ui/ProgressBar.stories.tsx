import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { ProgressBar } from './ProgressBar'

const meta = {
  title: 'UI/ProgressBar',
  component: ProgressBar,
  args: { value: 64, 'aria-label': 'Process progress', showLabel: true },
  decorators: [
    (Story) => (
      <div className="w-popup-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressBar>

export default meta
type Story = StoryObj<typeof meta>

export const WithLabel: Story = {
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('progressbar', { name: 'Process progress' })
    await expect(bar).toHaveAttribute('aria-valuenow', '64')
    await expect(canvas.getByText('64%')).toBeVisible()
  },
}

export const WithoutLabel: Story = { args: { showLabel: false, value: 30 } }

export const ClampsAndRounds: Story = {
  args: { value: 140.6 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    await expect(canvas.getByText('100%')).toBeVisible()
  },
}

export const Empty: Story = { args: { value: 0 } }

export const NegativeClampsToZero: Story = {
  args: { value: -20 },
  play: async ({ canvas }) => {
    // covers: AC-7
    await expect(canvas.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
    await expect(canvas.getByText('0%')).toBeVisible()
  },
}

export const LabelHiddenStillExposesValue: Story = {
  args: { value: 30.4, showLabel: false },
  play: async ({ canvas }) => {
    // covers: AC-7
    const bar = canvas.getByRole('progressbar', { name: 'Process progress' })
    await expect(bar).toHaveAttribute('aria-valuenow', '30')
    await expect(bar).toHaveAttribute('aria-valuemin', '0')
    await expect(bar).toHaveAttribute('aria-valuemax', '100')
    await expect(canvas.queryByText('30%')).toBeNull()
  },
}
