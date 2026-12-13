import { create } from 'zustand'
import { bootFixture, bootToday } from './boot'
import { FIXTURE_USER } from './fixtures/user'
import type { DateKey, StintClock, User } from './types'

export interface SessionState {
  readonly today: DateKey
  readonly clock: StintClock | null
  readonly user: User | null
}

/** Live state that changes while the app runs: today's date, the Stint clock and the signed in user. Kept apart from items so a tick never redraws the grid. */
export const useSessionStore = create<SessionState>()(() => ({ today: bootToday, clock: bootFixture.clock, user: FIXTURE_USER }))
