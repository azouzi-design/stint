import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { formatMinutes } from '@/lib/dates'
import { Checkmark1Icon, ChevronBottomIcon, ClockIcon } from './icons'
import { TimeSelect } from './TimeSelect'

const OPTIONS = Array.from({ length: 96 }, (_, step) => ({ value: step * 15, label: formatMinutes(step * 15) }))

function Controlled() {
  const [value, setValue] = useState(670)
  const options = [...OPTIONS, { value: 670, label: '11:10' }].sort((a, b) => a.value - b.value)
  return (
    <TimeSelect
      aria-label="Start"
      value={value}
      options={options}
      onChange={setValue}
      icon={<ClockIcon />}
      chevron={<ChevronBottomIcon />}
      checkIcon={<Checkmark1Icon />}
    />
  )
}

const meta = {
  title: 'UI/TimeSelect',
  component: Controlled,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Controlled>

export default meta
type Story = StoryObj<typeof meta>

export const PickByKeyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Start' })
    await expect(trigger).toHaveTextContent('11:10')
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    const selected = await screen.findByRole('option', { name: '11:10' })
    await waitFor(() => expect(selected).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    await expect(trigger).toHaveTextContent('11:15')
    await waitFor(() => expect(trigger).toHaveFocus())
  },
}
