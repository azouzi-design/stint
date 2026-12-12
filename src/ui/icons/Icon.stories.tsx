import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { IconSvg } from './Icon'
import { ICON_SIZES } from './sizes'

// A stand in shape, only to exercise the wrapper. The real icons get their own gallery story.
const outline = (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7V12L15 14" />
  </>
)
const solid = <circle cx="12" cy="12" r="10" />

const meta = {
  title: 'UI/Icons/IconSvg',
  component: IconSvg,
  args: { outline, solid },
} satisfies Meta<typeof IconSvg>

export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-4 text-icon">
      {ICON_SIZES.map((size) => (
        <IconSvg key={size} {...args} size={size} data-testid={`icon-${size}`} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    // covers: AC-3, AC-4 (every size draws in the 24 unit box, stroke 2 scaled by the browser, no vector-effect)
    for (const size of ICON_SIZES) {
      const svg = canvas.getByTestId(`icon-${size}`)
      await expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
      await expect(svg).toHaveAttribute('width', String(size))
      await expect(svg).toHaveAttribute('height', String(size))
      const group = svg.querySelector('g')
      await expect(group).toHaveAttribute('stroke', 'currentColor')
      await expect(group).toHaveAttribute('stroke-width', '2')
      await expect(group).toHaveAttribute('stroke-linecap', 'round')
      await expect(group).toHaveAttribute('stroke-linejoin', 'round')
      await expect(svg.querySelector('[vector-effect]')).toBeNull()
      await expect(svg.getBoundingClientRect().width).toBe(size)
    }
  },
}

export const Filled: Story = {
  args: { filled: true },
  render: (args) => <IconSvg {...args} data-testid="filled" />,
  play: async ({ canvas }) => {
    // covers: AC-3, AC-4 (filled is solid shapes with no stroke, still currentColor)
    const svg = canvas.getByTestId('filled')
    const group = svg.querySelector('g')
    await expect(group).toHaveAttribute('fill', 'currentColor')
    await expect(group).not.toHaveAttribute('stroke')
    await expect(svg).toHaveAttribute('width', '16')
  },
}

export const FollowsTextColor: Story = {
  render: (args) => (
    <span className="text-destructive">
      <IconSvg {...args} data-testid="colored" />
    </span>
  ),
  play: async ({ canvas }) => {
    // covers: AC-3 (the drawn color is the parent's text color)
    const svg = canvas.getByTestId('colored')
    const group = svg.querySelector('g')
    if (!group) throw new Error('no group')
    await expect(getComputedStyle(group).stroke).toBe('rgb(218, 47, 53)')
    await expect(getComputedStyle(svg).color).toBe('rgb(218, 47, 53)')
  },
}

export const ParentSizeWins: Story = {
  render: (args) => (
    <span className="block size-40">
      <IconSvg {...args} size={12} className="size-full" data-testid="sized" />
    </span>
  ),
  play: async ({ canvas }) => {
    // covers: AC-3 (a CSS size from the parent beats the width and height attributes)
    const box = canvas.getByTestId('sized').getBoundingClientRect()
    await expect([Math.round(box.width), Math.round(box.height)]).toEqual([40, 40])
  },
}

export const Decorative: Story = {
  render: (args) => <IconSvg {...args} data-testid="decor" />,
  play: async ({ canvas }) => {
    // covers: AC-5 (no name means hidden from screen readers)
    const svg = canvas.getByTestId('decor')
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
    await expect(svg).toHaveAttribute('focusable', 'false')
    await expect(svg).not.toHaveAttribute('role')
  },
}

export const Named: Story = {
  args: { 'aria-label': 'Clock' },
  play: async ({ canvas }) => {
    // covers: AC-5 (a name makes it an image)
    const svg = canvas.getByRole('img', { name: 'Clock' })
    await expect(svg).not.toHaveAttribute('aria-hidden')
  },
}
