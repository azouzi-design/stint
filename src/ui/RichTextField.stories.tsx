import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { richText, richTextToPlain } from '@/lib/rich-text'
import { RichTextField } from './RichTextField'

// The editor is a lazy chunk: its first load can take longer than the default wait.
const LOADING = { timeout: 10_000 }

const meta = {
  title: 'UI/RichTextField',
  component: RichTextField,
  args: { value: null, onChange: fn(), 'aria-label': 'Notes', placeholder: 'Add notes' },
  decorators: [
    (Story) => (
      <div className="w-popup-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RichTextField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const box = await canvas.findByRole('textbox', { name: 'Notes' }, LOADING)
    await expect(canvas.getByText('Add notes')).toBeVisible()
    await userEvent.click(box)
    await userEvent.keyboard('See https://example.com/a now')
    await waitFor(() => expect(box.querySelector('a')).toHaveAttribute('href', 'https://example.com/a'))
    await expect(canvas.queryByText('Add notes')).toBeNull()
    const onChange = args.onChange as ReturnType<typeof fn>
    await expect(richTextToPlain(onChange.mock.lastCall?.[0])).toBe('See https://example.com/a now')
  },
}

export const Long: Story = {
  args: { value: richText(...Array.from({ length: 20 }, (_, line) => `Line ${line + 1} of the notes.`)) },
  play: async ({ canvas }) => {
    const box = await canvas.findByRole('textbox', { name: 'Notes' }, LOADING)
    const scroller = box.parentElement?.parentElement as HTMLElement
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
  },
}
