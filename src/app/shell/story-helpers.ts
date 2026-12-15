// Story and test helpers: boot the view store from an in memory history, so a story never touches the real address bar.
import { fixtureLoader } from '@/data/story-fixture'
import { busyDay, type Scenario } from '@/data/fixtures/scenarios'
import { createMemoryHistory } from '../view/history-adapter'
import { startUrlSync } from '../view/url-sync'

type MemoryHistory = ReturnType<typeof createMemoryHistory>

const current: { stop: () => void; history: MemoryHistory } = { stop: () => undefined, history: createMemoryHistory() }

/** A Storybook loader: loads the busy fixture (today is Wed 16 Dec 2026), then boots the view from `search`. */
export const bootShell = (search = '') => bootScenario(busyDay, search)

/** A Storybook loader: loads one scenario with today fixed at Wed 16 Dec 2026, then boots the view from `search`. */
export const bootScenario =
  (scenario: Scenario, search = '') =>
  () => {
    fixtureLoader(scenario)()
    current.stop()
    current.history = createMemoryHistory(search)
    current.stop = startUrlSync(current.history)
  }

/** The memory history of the story that is running. */
export const storyHistory = (): MemoryHistory => current.history

/** Resizes the test browser window. Returns false outside the Vitest browser run (plain Storybook), where layout checks are skipped. */
export async function setViewport(width: number, height: number): Promise<boolean> {
  try {
    const { page } = await import('vitest/browser')
    await page.viewport(width, height)
    return true
  } catch {
    return false
  }
}

/** The window size the shell stories are written for. */
export const DESKTOP = { width: 1440, height: 880 } as const

/** Turns `prefers-reduced-motion: reduce` on or off in the test browser. Returns false outside the Vitest browser run. */
export async function setReducedMotion(on: boolean): Promise<boolean> {
  try {
    const { cdp } = await import('vitest/browser')
    // The Playwright provider adds `send` to the session type; this project does not load those types here.
    const session = cdp() as unknown as { send: (method: string, params: unknown) => Promise<unknown> }
    await session.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }],
    })
    return true
  } catch {
    return false
  }
}
