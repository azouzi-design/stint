import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { Button } from './Button'
import { TextArea, TextField } from './fields'
import { IconButton } from './IconButton'
import { LinkField } from './LinkField'
import { PopupShell } from './PopupShell'
import { ProgressBar } from './ProgressBar'
import { SegmentedControl } from './SegmentedControl'
import { CalendarIcon, CloseIcon, DotsIcon, HeartIcon, LinkIcon, OpenIcon, RepeatIcon } from './stories/placeholder-icons'

function EventPopup({ defaultOpen = false }: { readonly defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const [liked, setLiked] = useState(false)
  return (
    <PopupShell
      open={open}
      onOpenChange={setOpen}
      trigger={<Button icon={<CalendarIcon />}>Everyaisle weekly</Button>}
      icon={<CalendarIcon />}
      title="Everyaisle weekly"
      closeIcon={<CloseIcon />}
      actions={
        <>
          <IconButton
            variant="ghost"
            aria-label="Favorite"
            icon={<HeartIcon />}
            pressed={liked}
            onClick={() => setLiked(!liked)}
          />
          <IconButton variant="ghost" aria-label="More actions" icon={<DotsIcon />} />
        </>
      }
    >
      <LinkField href="https://luma.com/mwyikykq?tk=h9L8Zo" icon={<LinkIcon />} openIcon={<OpenIcon />} />
      <TextArea aria-label="Notes" placeholder="Add notes" className="max-h-160" />
    </PopupShell>
  )
}

const meta = {
  title: 'UI/PopupShell',
  component: EventPopup,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof EventPopup>

export default meta
type Story = StoryObj<typeof meta>

export const EventHeaderWithTrigger: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Everyaisle weekly' })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', { name: 'Everyaisle weekly' })
    await waitFor(() => expect(dialog).toBeVisible())
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

export const ClosesWithCloseButton: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Everyaisle weekly' })
    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

export const ClosesOnOutsideClick: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Everyaisle weekly' }))
    await screen.findByRole('dialog')
    await userEvent.click(document.body)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  },
}

function AnchoredPopup() {
  const [open, setOpen] = useState(false)
  return (
    <PopupShell
      open={open}
      onOpenChange={setOpen}
      width="sm"
      anchor={
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-20 w-192 items-center gap-4 rounded-4 bg-project-teal-tint px-4 text-12 font-medium outline-hidden focus-visible:shadow-focus"
        >
          Morning routine
        </button>
      }
      icon={<RepeatIcon />}
      title="Routine"
      closeIcon={<CloseIcon />}
      actions={<IconButton variant="ghost" aria-label="More actions" icon={<DotsIcon />} />}
    >
      <SegmentedControl
        aria-label="Repeat"
        value="daily"
        onValueChange={() => {}}
        items={[
          { value: 'daily', label: 'Daily' },
          { value: 'weekly', label: 'Weekly' },
          { value: 'monthly', label: 'Monthly' },
        ]}
      />
    </PopupShell>
  )
}

export const RoutineWithAnchor: Story = {
  render: () => <AnchoredPopup />,
  play: async ({ canvas, userEvent }) => {
    const item = canvas.getByRole('button', { name: 'Morning routine' })
    await userEvent.click(item)
    await screen.findByRole('dialog', { name: 'Routine' })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(item).toHaveFocus()
  },
}

function EdgePopup() {
  const [open, setOpen] = useState(true)
  return (
    <div className="flex w-full justify-end p-8">
      <PopupShell
        open={open}
        onOpenChange={setOpen}
        trigger={<Button>At the edge</Button>}
        icon={<CalendarIcon />}
        title="A popup opened at the right edge of the screen"
        closeIcon={<CloseIcon />}
      >
        <TextField aria-label="Title" defaultValue="Stays on screen" />
        <ProgressBar value={42} aria-label="Progress" showLabel />
      </PopupShell>
    </div>
  )
}

export const StaysOnScreenAtTheEdge: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <EdgePopup />,
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => {
      const rect = dialog.getBoundingClientRect()
      return expect(rect.right).toBeLessThanOrEqual(window.innerWidth)
    })
  },
}
