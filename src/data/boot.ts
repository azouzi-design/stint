import { toDateKey } from '@/lib/dates'
import { buildFixtures } from './fixtures/build-fixtures'

// The one place the real clock is read to start the app: both stores begin from this fixture.
const bootNow = new Date()

/** The fixture the app starts with (Phase 1: built from the clock at load, nothing persists). */
export const bootFixture = buildFixtures(bootNow)

/** Today's date at load. */
export const bootToday = toDateKey(bootNow)
