import { StrictMode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, waitFor, within } from 'storybook/test'
import App from './App'
import { bootShell, DESKTOP, setViewport, storyHistory } from './shell/story-helpers'
import { useRegistry } from './shortcuts/registry'

const meta = {
  title: 'App/Shell',
  component: App,
  parameters: { layout: 'fullscreen' },
  loaders: [bootShell()],
  // Every story starts at the desktop size, whatever the story before it resized to.
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height)
  },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

const label = (canvas: ReturnType<typeof within>) => canvas.getByRole('button', { name: /Dec 2026|December 2026/ })
/** The whole empty Stint bar: the box around its field. */
const stintBar = (canvas: ReturnType<typeof within>) =>
  canvas.getByRole('textbox', { name: 'Start a Stint' }).closest('label') as HTMLElement
const panelButton = (canvas: ReturnType<typeof within>, name: 'Stats' | 'Plan') =>
  canvas.getByRole('button', { name: new RegExp(`^${name}`) })

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('main', { name: 'Calendar' })).toBeVisible()
    await expect(canvas.getByRole('navigation', { name: 'Calendar controls' })).toBeVisible()
    await expect(label(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(label(canvas)).toHaveAttribute('aria-keyshortcuts', 'C')
    await expect(canvas.getByRole('textbox', { name: 'Start a Stint' })).toHaveAttribute('aria-keyshortcuts', 'K')
    await expect(panelButton(canvas, 'Stats')).toHaveAttribute('aria-pressed', 'false')
    await expect(panelButton(canvas, 'Plan')).toHaveAttribute('aria-pressed', 'false')
    await expect(canvas.getByRole('button', { name: 'Account menu, Alex Martin' })).toHaveTextContent('AM')
  },
}

export const FrameMatchesFigma: Story = {
  play: async ({ canvas }) => {
    if (!(await setViewport(1440, 880))) return
    const rect = (element: Element) => element.getBoundingClientRect()
    const main = rect(canvas.getByRole('main'))
    const bar = rect(canvas.getByRole('navigation'))
    await expect(main.top).toBe(16)
    await expect(main.left).toBe(16)
    await expect(1440 - main.right).toBe(16)
    await expect(bar.height).toBe(40)
    await expect(bar.top - main.bottom).toBe(12)
    await expect(880 - bar.bottom).toBe(12)
    const stint = rect(stintBar(canvas))
    await expect(Math.abs(stint.left + stint.width / 2 - 720)).toBeLessThan(1)
    await expect(stint.width).toBe(440)
    await expect(rect(canvas.getByRole('button', { name: /Account menu/ })).width).toBe(36)
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(880)
  },
}

export const HappyPath: Story = {
  play: async ({ canvas, userEvent }) => {
    const history = storyHistory()
    await userEvent.keyboard('p')
    await expect(await canvas.findByRole('complementary', { name: 'Plan' })).toBeVisible()
    await expect(panelButton(canvas, 'Plan')).toHaveAttribute('aria-pressed', 'true')
    await expect(history.read()).toBe('?panel=plan')
    await userEvent.keyboard('s')
    await expect(await canvas.findByRole('complementary', { name: 'Stats' })).toBeVisible()
    await expect(canvas.queryByRole('complementary', { name: 'Plan' })).toBeNull()
    await expect(panelButton(canvas, 'Plan')).toHaveAttribute('aria-pressed', 'false')
    await expect(history.read()).toBe('?panel=stats')
    await userEvent.keyboard('{ArrowRight}')
    await expect(label(canvas)).toHaveTextContent('21-27 Dec 2026')
    await expect(history.read()).toBe('?panel=stats&date=2026-12-23')
    await userEvent.keyboard('m')
    await expect(label(canvas)).toHaveTextContent('December 2026')
    history.back()
    await waitFor(() => expect(label(canvas)).toHaveTextContent('21-27 Dec 2026'))
    await userEvent.keyboard('t')
    await expect(label(canvas)).toHaveTextContent('14-20 Dec 2026')
    await userEvent.keyboard('s')
    await waitFor(() => expect(canvas.queryByRole('complementary')).toBeNull())
  },
}

export const PlanOpen: Story = {
  loaders: [bootShell('?panel=plan')],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('complementary', { name: 'Plan' })).toBeVisible()
    await waitFor(() => expect(canvas.getByText('Coming soon')).toBeVisible(), { timeout: 10_000 })
  },
}

export const StatsOpen: Story = {
  loaders: [bootShell('?panel=stats')],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('complementary', { name: 'Stats' })).toBeVisible()
  },
}

export const NotesOpen: Story = {
  loaders: [bootShell('?panel=notes')],
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', { name: 'Notes' })
    await waitFor(() => expect(dialog).toBeVisible())
    await userEvent.keyboard('s')
    await userEvent.keyboard('w')
    await userEvent.keyboard('{ArrowRight}')
    await expect(storyHistory().read()).toBe('?panel=notes')
    await expect(screen.queryByRole('complementary')).toBeNull()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(storyHistory().read()).toBe('')
  },
}

export const DateRangeOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('c')
    const popover = await screen.findByRole('dialog', { name: 'Date range' })
    await waitFor(() => expect(popover).toBeVisible())
    await userEvent.keyboard('c')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(label(canvas)).toHaveFocus()
    await userEvent.click(label(canvas))
    await waitFor(async () => expect(await screen.findByRole('dialog', { name: 'Date range' })).toBeVisible())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(label(canvas)).toHaveFocus()
  },
}

export const AccountMenuOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Account menu, Alex Martin' }))
    const item = await screen.findByRole('menuitem', { name: /Settings/ })
    await expect(item).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('p')
    await expect(canvas.queryByRole('complementary')).toBeNull()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  },
}

export const OverlayStack: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('p')
    await canvas.findByRole('complementary', { name: 'Plan' })
    await userEvent.keyboard('c')
    await screen.findByRole('dialog', { name: 'Date range' })
    await userEvent.keyboard('p')
    await expect(canvas.getByRole('complementary', { name: 'Plan' })).toBeVisible()
    await userEvent.keyboard('w')
    await userEvent.keyboard('m')
    await expect(label(canvas)).toHaveTextContent('December 2026')
    await expect(screen.getByRole('dialog', { name: 'Date range' })).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(canvas.getByRole('complementary', { name: 'Plan' })).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('complementary')).toBeNull())
  },
}

export const ClickWhileOverlayOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('c')
    await screen.findByRole('dialog', { name: 'Date range' })
    await userEvent.click(panelButton(canvas, 'Stats'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await expect(await canvas.findByRole('complementary', { name: 'Stats' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Account menu, Alex Martin' }))
    await screen.findByRole('menu')
    await userEvent.click(panelButton(canvas, 'Plan'))
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await expect(await canvas.findByRole('complementary', { name: 'Plan' })).toBeVisible()
  },
}

export const FocusMovesToStintBar: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('k')
    await expect(canvas.getByRole('textbox', { name: 'Start a Stint' })).toHaveFocus()
  },
}

export const FocusReturnsToBarButton: Story = {
  loaders: [bootShell('?panel=plan')],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close Plan' }))
    await waitFor(() => expect(canvas.queryByRole('complementary')).toBeNull())
    await waitFor(() => expect(panelButton(canvas, 'Plan')).toHaveFocus())
  },
}

export const PanelOpenDoesNotMoveFocus: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('main'))
    await userEvent.keyboard('p')
    await canvas.findByRole('complementary', { name: 'Plan' })
    await expect(canvas.getByRole('main')).toHaveFocus()
  },
}

export const TypingGuard: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = document.createElement('input')
    field.setAttribute('aria-label', 'Scratch field')
    document.body.append(field)
    field.focus()
    await userEvent.keyboard('cspkwmt')
    await userEvent.keyboard('{ArrowRight}{Escape}')
    await expect(label(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(canvas.queryByRole('complementary')).toBeNull()
    await expect(screen.queryByRole('dialog')).toBeNull()
    await expect(storyHistory().read()).toBe('')
    field.remove()

    document.body.focus()
    // IME composition, a held modifier and key repeat do nothing.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', isComposing: true, bubbles: true }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', keyCode: 229, bubbles: true }))
    await userEvent.keyboard('{Meta>}c{/Meta}')
    await userEvent.keyboard('{Control>}p{/Control}')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true, bubbles: true }))
    await expect(label(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(screen.queryByRole('dialog')).toBeNull()
    await expect(canvas.queryByRole('complementary')).toBeNull()
  },
}

export const BadUrl: Story = {
  loaders: [bootShell('?view=year&date=2026-13-40&panel=foo')],
  play: async ({ canvas }) => {
    await expect(label(canvas)).toHaveTextContent('14-20 Dec 2026')
    await expect(canvas.queryByRole('complementary')).toBeNull()
    await expect(storyHistory().entries()).toEqual({ list: [''], index: 0 })
  },
}

export const ForeignParamsSurvive: Story = {
  loaders: [bootShell('?id=app-shell--default&viewMode=story')],
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('p')
    await canvas.findByRole('complementary', { name: 'Plan' })
    await expect(storyHistory().read()).toBe('?id=app-shell--default&viewMode=story&date=2026-12-23&panel=plan')
  },
}

export const NarrowPanelOverlaysCalendar: Story = {
  loaders: [bootShell('?panel=plan')],
  play: async ({ canvas }) => {
    if (!(await setViewport(800, 800))) return
    const aside = canvas.getByRole('complementary', { name: 'Plan' })
    const main = canvas.getByRole('main')
    await expect(aside.getBoundingClientRect().left).toBeGreaterThan(main.getBoundingClientRect().left)
    await expect(main.getBoundingClientRect().width).toBe(800 - 32)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(800)
    const stint = stintBar(canvas).getBoundingClientRect()
    const date = label(canvas).getBoundingClientRect()
    const stats = panelButton(canvas, 'Stats').getBoundingClientRect()
    await expect(stint.left).toBeGreaterThanOrEqual(date.right)
    await expect(stint.right).toBeLessThanOrEqual(stats.left)
    await expect(Math.abs(stint.left + stint.width / 2 - 400)).toBeLessThan(1)
    await expect(label(canvas).getBoundingClientRect().height).toBe(40)
  },
}

export const WidePanelNarrowsCalendar: Story = {
  loaders: [bootShell('?panel=plan')],
  play: async ({ canvas }) => {
    if (!(await setViewport(1100, 800))) return
    const main = canvas.getByRole('main').getBoundingClientRect()
    const aside = canvas.getByRole('complementary', { name: 'Plan' }).getBoundingClientRect()
    await expect(main.right).toBeLessThanOrEqual(aside.left)
    await expect(aside.width).toBe(360)
  },
}

export const StrictModeLifecycle: Story = {
  render: () => (
    <StrictMode>
      <App />
    </StrictMode>
  ),
  play: async ({ canvas, userEvent }) => {
    const warn = fn()
    const original = console.error
    console.error = warn
    try {
      for (let round = 0; round < 2; round += 1) {
        await userEvent.keyboard('c')
        await screen.findByRole('dialog', { name: 'Date range' })
        await userEvent.keyboard('c')
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      }
      await userEvent.click(canvas.getByRole('button', { name: 'Account menu, Alex Martin' }))
      await screen.findByRole('menu')
      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
      await expect(useRegistry.getState().stack.map((entry) => entry.scope)).toEqual(['app'])
      await expect(warn).not.toHaveBeenCalled()
      await userEvent.keyboard('s')
      await expect(await canvas.findByRole('complementary', { name: 'Stats' })).toBeVisible()
    } finally {
      console.error = original
    }
  },
}

export const TabOrder: Story = {
  play: async ({ canvas, userEvent }) => {
    // The week grid is one Tab stop, so the first Tab lands inside it.
    await userEvent.tab()
    await expect(canvas.getByRole('region', { name: /^Week of/ }).contains(document.activeElement)).toBe(true)
    const names = ['Calendar', /Dec 2026/, /Start a Stint/, /^Stats/, /^Plan/, /Account menu/]
    for (const name of names.slice(1)) {
      await userEvent.tab()
      const role = String(name) === '/Start a Stint/' ? 'textbox' : 'button'
      const target = typeof name === 'string' ? canvas.getByRole('main') : canvas.getByRole(role, { name })
      await expect(target).toHaveFocus()
    }
  },
}
