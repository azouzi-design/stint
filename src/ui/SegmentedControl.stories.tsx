import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { SegmentedControl, type SegmentedItem } from './SegmentedControl'

type View = 'week' | 'month' | 'notes'

const views: readonly SegmentedItem<View>[] = [
  { value: 'week', label: 'Week', shortcut: 'W' },
  { value: 'month', label: 'Month', shortcut: 'M' },
  { value: 'notes', label: 'Notes', shortcut: 'N' },
]

function Controlled({ size, onChange }: { readonly size?: 'md' | 'lg'; readonly onChange?: (v: View) => void }) {
  const [view, setView] = useState<View>('week')
  return (
    <div className="w-popup-sm">
      <SegmentedControl
        aria-label="View"
        size={size}
        value={view}
        items={views}
        onValueChange={(next) => {
          setView(next)
          onChange?.(next)
        }}
      />
    </div>
  )
}

const meta = {
  title: 'UI/SegmentedControl',
  component: Controlled,
  args: { onChange: fn() },
} satisfies Meta<typeof Controlled>

export default meta
type Story = StoryObj<typeof meta>

// Arrow keys are held (`>`) then released: Radix checks on the focus that follows a held arrow key.
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const week = canvas.getByRole('radio', { name: /Week/ })
    const month = canvas.getByRole('radio', { name: /Month/ })
    await expect(week).toBeChecked()
    await userEvent.tab()
    await expect(week).toHaveFocus()
    await userEvent.keyboard('{ArrowRight>}{/ArrowRight}')
    await expect(month).toHaveFocus()
    await expect(month).toBeChecked()
    await expect(week).not.toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith('month')
    await expect(canvas.getAllByRole('radio').filter((radio) => radio.getAttribute('aria-checked') === 'true')).toHaveLength(1)
  },
}

export const WrapsAround: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowLeft>}{/ArrowLeft}')
    await expect(canvas.getByRole('radio', { name: /Notes/ })).toBeChecked()
  },
}

export const Large: Story = { args: { size: 'lg' } }

function RoutineRepeatControl() {
  const [value, setValue] = useState('daily')
  return (
      <div className="w-popup-sm">
        <SegmentedControl
          aria-label="Repeat"
          value={value}
          onValueChange={setValue}
          items={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
          ]}
        />
    </div>
  )
}

export const RoutineRepeat: Story = { render: () => <RoutineRepeatControl /> }
