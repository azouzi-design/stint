import { toDateKey } from '@/lib/dates'
import { buildFixtures, type StintOption } from './fixtures/build-fixtures'

// The one place the real clock is read to start the app: both stores begin from this fixture.
const bootNow = new Date()

const STINT_OPTIONS: readonly StintOption[] = ['none', 'paused', 'noTimecap', 'firstMinute', 'timeUp', 'almostUp']

/** Dev only: `?stint=timeUp` and friends pick the live Stint the app starts with, so every state can be seen. */
function devStintOption(): StintOption | undefined {
  if (!import.meta.env.DEV || typeof window === 'undefined') return undefined
  const asked = new URLSearchParams(window.location.search).get('stint')
  return STINT_OPTIONS.find((option) => option === asked)
}

/** The fixture the app starts with (Phase 1: built from the clock at load, nothing persists). */
export const bootFixture = buildFixtures(bootNow, { stint: devStintOption() })

/** Today's date at load. */
export const bootToday = toDateKey(bootNow)
