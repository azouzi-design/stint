import { create } from 'zustand'
import { bootFixture, bootToday } from './boot'
import type { DateKey, StintClock } from './types'

export interface SessionState {
  readonly today: DateKey
  readonly clock: StintClock | null
}

/** Live state that changes while the app runs: today's date and the Stint clock. Kept apart from items so a tick never redraws the grid. */
export const useSessionStore = create<SessionState>()(() => ({ today: bootToday, clock: bootFixture.clock }))
