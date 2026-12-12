import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import * as icons from './index'
import { ICON_SIZES } from './sizes'

const entries = Object.entries(icons)

// Every generated icon, outline and filled, at every size. It grows by itself when sync adds an icon.
function Gallery() {
  return (
    <div className="flex flex-col gap-24 text-icon">
      {entries.map(([name, Icon]) => (
        <section key={name} aria-label={name} className="flex items-center gap-16">
          <code className="w-160 text-foreground-tertiary">{name}</code>
          {[false, true].map((filled) => (
            <div key={String(filled)} className="flex items-center gap-12" data-filled={filled}>
              {ICON_SIZES.map((size) => (
                <Icon key={size} filled={filled} size={size} />
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

const meta = { title: 'UI/Icons/Gallery', component: Gallery } satisfies Meta<typeof Gallery>

export default meta
type Story = StoryObj<typeof meta>

export const AllIcons: Story = {
  play: async ({ canvasElement }) => {
    // covers: AC-3, AC-4, AC-7 (each icon draws both variants at all six sizes, in the 24 unit box)
    await expect(entries.length).toBeGreaterThan(0)
    for (const [name] of entries) {
      const row = canvasElement.querySelector(`section[aria-label="${name}"]`)
      const svgs = [...(row?.querySelectorAll('svg') ?? [])]
      await expect(svgs).toHaveLength(ICON_SIZES.length * 2)
      for (const svg of svgs) {
        await expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
        await expect(svg.querySelector('path, circle, rect, ellipse, line, polyline, polygon')).not.toBeNull()
      }
      const sizes = [...svgs.slice(0, ICON_SIZES.length)].map((svg) => svg.getBoundingClientRect().width)
      await expect(sizes).toEqual([...ICON_SIZES])
    }
  },
}
