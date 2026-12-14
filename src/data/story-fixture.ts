import type { Scenario } from './fixtures/scenarios'
import { loadFixture } from './actions'

/** A fixed moment for stories (a Wednesday at 10:30), so they render the same every day. */
export const STORY_NOW = new Date(2026, 11, 16, 10, 30)

/** A Storybook loader that fills the data stores with a scenario before a story renders: `loaders: [fixtureLoader(busyDay)]`. */
export function fixtureLoader(scenario: Scenario, now: Date = STORY_NOW): () => void {
  return () => loadFixture(scenario(now), now)
}
