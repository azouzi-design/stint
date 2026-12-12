import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { StintMark } from './StintMark'
import { ICON_SIZES } from './icons/sizes'

const meta = { title: 'UI/StintMark', component: StintMark } satisfies Meta<typeof StintMark>

export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-16 text-foreground">
      {ICON_SIZES.map((size) => (
        <StintMark key={size} {...args} size={size} data-testid={`mark-${size}`} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    // covers: AC-3 (same size scale and currentColor as an icon, decorative by default)
    for (const size of ICON_SIZES) {
      const svg = canvas.getByTestId(`mark-${size}`)
      await expect(svg.getBoundingClientRect().width).toBe(size)
      await expect(svg).toHaveAttribute('aria-hidden', 'true')
      await expect(svg).toHaveAttribute('fill', 'currentColor')
    }
  },
}

export const Named: Story = {
  args: { 'aria-label': 'Stint' },
  play: async ({ canvas }) => {
    // covers: AC-5
    await expect(canvas.getByRole('img', { name: 'Stint' })).toBeVisible()
  },
}
