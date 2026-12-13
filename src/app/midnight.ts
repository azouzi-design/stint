import { setToday } from '@/data'
import { msUntilMidnight, toDateKey } from '@/lib/dates'

/** Moves `today` forward at every local midnight; returns a function that stops the timer. */
export function startMidnightTimer(): () => void {
  const state: { timer: ReturnType<typeof setTimeout> | undefined } = { timer: undefined }
  const schedule = () => {
    // A little past midnight, so the new day has really started.
    state.timer = setTimeout(() => {
      setToday(toDateKey(new Date()))
      schedule()
    }, msUntilMidnight(new Date()) + 100)
  }
  schedule()
  return () => clearTimeout(state.timer)
}
