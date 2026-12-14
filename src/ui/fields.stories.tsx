import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { TextArea, TextField } from './fields'
import { Calendar1Icon } from './icons'

// Fields take one of three label props (a union), so each story renders them directly.
const meta = {
  title: 'UI/Fields',
  decorators: [
    (Story) => (
      <div className="w-popup-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Field: Story = {
  render: () => <TextField aria-label="Title" placeholder="Add a title" />,
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Title' })
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.keyboard('Weekly review')
    await expect(input).toHaveValue('Weekly review')
  },
}

export const FieldWithIcon: Story = {
  render: () => <TextField aria-label="Date" icon={<Calendar1Icon />} placeholder="Pick a date" />,
}

export const FieldLongText: Story = {
  render: () => (
    <TextField
      aria-label="Title"
      defaultValue="A very long title that keeps going well past the edge of the field and should not wrap"
    />
  ),
  play: async ({ canvas }) => {
    // covers: AC-7 (overflows on one line instead of growing)
    const input = canvas.getByRole('textbox', { name: 'Title' })
    await expect(input.scrollWidth).toBeGreaterThan(input.clientWidth)
    await expect(input.parentElement?.getBoundingClientRect().height).toBeLessThan(40)
  },
}

export const FieldInvalid: Story = {
  render: () => <TextField aria-label="Start time" aria-invalid defaultValue="Not a time" />,
  play: async ({ canvas }) => {
    // covers: AC-7 (the invalid state reaches the input, not just the border)
    await expect(canvas.getByRole('textbox', { name: 'Start time' })).toHaveAttribute('aria-invalid', 'true')
  },
}

export const FieldReadOnly: Story = {
  render: () => <TextField aria-label="Created" readOnly defaultValue="Read only value" />,
  play: async ({ canvas, userEvent }) => {
    // covers: AC-7
    const input = canvas.getByRole('textbox', { name: 'Created' })
    await userEvent.type(input, 'more')
    await expect(input).toHaveValue('Read only value')
  },
}

function DisabledBetweenFields() {
  return (
    <div className="flex flex-col gap-6">
      <TextField aria-label="Title" disabled defaultValue="Disabled" />
      <TextField aria-label="Location" />
    </div>
  )
}

export const FieldDisabled: Story = {
  render: () => <DisabledBetweenFields />,
  play: async ({ canvas, userEvent }) => {
    // covers: AC-7 (a disabled field leaves the Tab order)
    await expect(canvas.getByRole('textbox', { name: 'Title' })).toBeDisabled()
    await userEvent.tab()
    await expect(canvas.getByRole('textbox', { name: 'Location' })).toHaveFocus()
  },
}

export const FieldWithLinkedLabel: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <label htmlFor="title-field" className="text-13 font-medium">
        Title
      </label>
      <TextField id="title-field" placeholder="Add a title" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Title' })).toBeVisible()
  },
}

export const Area: Story = {
  render: () => <TextArea aria-label="Reminder message" placeholder="Reminder message (optional)" className="max-h-160" />,
  play: async ({ canvas, userEvent }) => {
    const area = canvas.getByRole('textbox', { name: 'Reminder message' })
    await userEvent.click(area)
    await userEvent.keyboard('First line{Enter}Second line')
    await expect(area).toHaveValue('First line\nSecond line')
  },
}

export const AreaInvalid: Story = {
  render: () => <TextArea aria-label="Notes" aria-invalid defaultValue="Something is wrong here" />,
  play: async ({ canvas }) => {
    // covers: AC-7
    await expect(canvas.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('aria-invalid', 'true')
  },
}

export const AreaDisabled: Story = {
  render: () => <TextArea aria-label="Notes" disabled defaultValue="Disabled" />,
  play: async ({ canvas }) => {
    // covers: AC-7
    await expect(canvas.getByRole('textbox', { name: 'Notes' })).toBeDisabled()
  },
}

export const AreaScrollsPastItsMaxHeight: Story = {
  render: () => (
    <TextArea
      aria-label="Notes"
      className="max-h-96"
      defaultValue={'line\n'.repeat(20)}
    />
  ),
  play: async ({ canvas }) => {
    // covers: AC-7 (grows up to the caller's max-h, then scrolls)
    const area = canvas.getByRole('textbox', { name: 'Notes' })
    await expect(Math.round(area.getBoundingClientRect().height)).toBeLessThanOrEqual(96)
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight)
  },
}
