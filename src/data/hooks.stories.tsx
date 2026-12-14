import { Profiler, useRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { busyDay, runningStint } from './fixtures/scenarios'
import { useItemsInRange, useNotes, useProjects, useStint } from './hooks'
import { useSessionStore } from './session-store'
import { fixtureLoader, STORY_NOW } from './story-fixture'

const TODAY = '2026-12-16'

function ItemsReader() {
  const items = useItemsInRange(TODAY, TODAY).get(TODAY) ?? []
  return <p>Items today: {items.length}</p>
}

function ClockReader() {
  const stint = useStint()
  return <p>Planned: {stint?.clock.plannedMin ?? 'none'}</p>
}

// Not a screen: a probe that shows what the hooks return and counts how often the item reader commits.
function HookProbe() {
  const commits = useRef(0)
  const output = useRef<HTMLDivElement>(null)
  const projects = useProjects()
  const notes = useNotes()
  const countCommit = () => {
    commits.current += 1
    if (output.current !== null) output.current.dataset.commits = String(commits.current)
  }
  return (
    <section aria-label="Hook probe">
      <p>Projects: {projects.length}</p>
      <p>Notes: {notes.length > 0 ? 'some' : 'none'}</p>
      <div ref={output} data-testid="item-reader">
        <Profiler id="items" onRender={countCommit}>
          <ItemsReader />
        </Profiler>
      </div>
      <ClockReader />
      <button
        type="button"
        onClick={() =>
          useSessionStore.setState((state) => ({ clock: state.clock && { ...state.clock, plannedMin: 25 } }))
        }
      >
        Tick the clock
      </button>
    </section>
  )
}

const meta = {
  title: 'Data/Hooks',
  component: HookProbe,
} satisfies Meta<typeof HookProbe>

export default meta
type Story = StoryObj<typeof meta>

export const ReadsTheLoadedScenario: Story = {
  loaders: [fixtureLoader(busyDay, STORY_NOW)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Projects: 5')).toBeVisible()
    await expect(canvas.getByText('Notes: some')).toBeVisible()
    // The busyDay scenario has no live Stint.
    await expect(canvas.getByText('Planned: none')).toBeVisible()
    await expect(canvas.getByText(/Items today: (1\d|[2-9]\d)/)).toBeVisible()
  },
}

export const ClockTickDoesNotRedrawItems: Story = {
  loaders: [fixtureLoader(runningStint, STORY_NOW)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Planned: 50')).toBeVisible()
    const before = canvas.getByTestId('item-reader').dataset.commits
    await userEvent.click(canvas.getByRole('button', { name: 'Tick the clock' }))
    // The clock reader moves on, the item reader does not commit again.
    await expect(canvas.getByText('Planned: 25')).toBeVisible()
    await expect(canvas.getByTestId('item-reader').dataset.commits).toBe(before)
  },
}
