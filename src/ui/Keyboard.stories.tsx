import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { Button } from './Button'
import { PopupShell } from './PopupShell'
import { SegmentedControl } from './SegmentedControl'
import { Calendar1Icon, CrossLargeIcon, PlusLargeIcon } from './icons'

// The spec's happy path: Tab through a Button, a SegmentedControl and a PopupShell.
function KeyboardTour() {
  const [view, setView] = useState('week')
  const [open, setOpen] = useState(false)
  return (
    <div className="flex items-center gap-8 bg-muted p-12">
      <Button icon={<PlusLargeIcon />} shortcut="C">Create</Button>
      <SegmentedControl
        aria-label="View"
        value={view}
        onValueChange={setView}
        items={[
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
        ]}
      />
      <PopupShell
        open={open}
        onOpenChange={setOpen}
        trigger={<Button>Open popup</Button>}
        icon={<Calendar1Icon />}
        title="Event"
        closeIcon={<CrossLargeIcon />}
      />
    </div>
  )
}

const meta = {
  title: 'UI/Keyboard tour',
  component: KeyboardTour,
} satisfies Meta<typeof KeyboardTour>

export default meta
type Story = StoryObj<typeof meta>

export const TabThrough: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: /Create/ })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('radio', { name: 'Week' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight>}{/ArrowRight}')
    await expect(canvas.getByRole('radio', { name: 'Month' })).toBeChecked()
    await userEvent.tab()
    const trigger = canvas.getByRole('button', { name: 'Open popup' })
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await screen.findByRole('dialog', { name: 'Event' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}
