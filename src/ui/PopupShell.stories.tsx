import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'
import { Button } from './Button'
import { TextArea, TextField } from './fields'
import { IconButton } from './IconButton'
import { LinkField } from './LinkField'
import { PopupShell } from './PopupShell'
import { ProgressBar } from './ProgressBar'
import { SegmentedControl } from './SegmentedControl'
import { Calendar1Icon, ChainLink4Icon, CrossLargeIcon, DotGrid1x3HorizontalIcon, Heart2Icon, RepeatIcon, SquareArrowTopRightIcon } from './icons'

function EventPopup({ defaultOpen = false }: { readonly defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const [liked, setLiked] = useState(false)
  return (
    <PopupShell
      open={open}
      onOpenChange={setOpen}
      trigger={<Button icon={<Calendar1Icon />}>Everyaisle weekly</Button>}
      icon={<Calendar1Icon />}
      title="Everyaisle weekly"
      closeIcon={<CrossLargeIcon />}
      actions={
        <>
          <IconButton
            variant="ghost"
            aria-label="Favorite"
            icon={<Heart2Icon />}
            pressed={liked}
            onClick={() => setLiked(!liked)}
          />
          <IconButton variant="ghost" aria-label="More actions" icon={<DotGrid1x3HorizontalIcon />} />
        </>
      }
    >
      <LinkField aria-label="Link" onChange={() => {}} value="https://luma.com/mwyikykq?tk=h9L8Zo" icon={<ChainLink4Icon />} openIcon={<SquareArrowTopRightIcon />} />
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
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Link' })).toHaveFocus())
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

export const HeaderActionsByKeyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    // covers: AC-8 (header buttons are reachable in order; the heart toggles)
    await userEvent.click(canvas.getByRole('button', { name: 'Everyaisle weekly' }))
    const dialog = await screen.findByRole('dialog', { name: 'Everyaisle weekly' })
    const heart = within(dialog).getByRole('button', { name: 'Favorite' })
    heart.focus()
    await expect(heart).toHaveAttribute('aria-pressed', 'false')
    await userEvent.keyboard('{Enter}')
    await expect(heart).toHaveAttribute('aria-pressed', 'true')
    await userEvent.tab()
    await expect(within(dialog).getByRole('button', { name: 'More actions' })).toHaveFocus()
    await userEvent.tab()
    await expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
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
      closeIcon={<CrossLargeIcon />}
      actions={<IconButton variant="ghost" aria-label="More actions" icon={<DotGrid1x3HorizontalIcon />} />}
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
        icon={<Calendar1Icon />}
        title="A popup opened at the right edge of the screen"
        closeIcon={<CrossLargeIcon />}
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

function HeaderlessPanel() {
  const [open, setOpen] = useState(false)
  return (
    <PopupShell
      open={open}
      onOpenChange={setOpen}
      header="hidden"
      title="Date range"
      width="calendar"
      initialFocus="[data-first]"
      trigger={<Button>14-20 Dec 2026</Button>}
    >
      <Button data-first>Today</Button>
    </PopupShell>
  )
}

/** A panel Figma draws without a header: named for screen readers, no close button, Esc still closes it. */
export const Headerless: Story = {
  render: () => <HeaderlessPanel />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '14-20 Dec 2026' }))
    const dialog = await screen.findByRole('dialog', { name: 'Date range' })
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Today' })).toHaveFocus())
    await expect(within(dialog).queryByRole('button', { name: 'Close' })).toBeNull()
    await expect(within(dialog).getByRole('heading', { name: 'Date range' })).toHaveClass('sr-only')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(canvas.getByRole('button', { name: '14-20 Dec 2026' })).toHaveFocus()
  },
}
