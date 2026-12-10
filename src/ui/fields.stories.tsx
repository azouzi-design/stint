import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { TextArea, TextField } from './fields'
import { CalendarIcon } from './stories/placeholder-icons'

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
  render: () => <TextField aria-label="Date" icon={<CalendarIcon />} placeholder="Pick a date" />,
}

export const FieldLongText: Story = {
  render: () => (
    <TextField
      aria-label="Title"
      defaultValue="A very long title that keeps going well past the edge of the field and should not wrap"
    />
  ),
}

export const FieldInvalid: Story = {
  render: () => <TextField aria-label="Start time" aria-invalid defaultValue="Not a time" />,
}

export const FieldReadOnly: Story = {
  render: () => <TextField aria-label="Created" readOnly defaultValue="Read only value" />,
}

export const FieldDisabled: Story = {
  render: () => <TextField aria-label="Title" disabled defaultValue="Disabled" />,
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
}

export const AreaDisabled: Story = {
  render: () => <TextArea aria-label="Notes" disabled defaultValue="Disabled" />,
}
