import { stintTime, type StintClock } from '@/data'
import { formatStintTime } from './format'

/** The bar's live time: what is left of the timecap, or the focused time with none. A timer, not a live region. */
export function LiveTime({ clock, now }: { readonly clock: StintClock; readonly now: Date }) {
  const { mode, ms } = stintTime(clock, now)
  const time = formatStintTime(ms, mode)
  return (
    <span role="timer" aria-label={`${time.spoken} ${mode}`} className="shrink-0 tabular-nums">
      {time.shown}
    </span>
  )
}
