import { useNowFor } from '@/app'
import { focusedMinutes, useStint, type StintItem, type TaskCounts } from '@/data'
import { stintFacts } from '@/lib/calendar-item'
import { StintFactsRow } from './StintFactsRow'

/** The bottom row of a running or paused Stint: the one part of the popup that reads the minute clock. */
export function LiveStintFacts({ stint, counts }: { readonly stint: StintItem; readonly counts: TaskCounts | undefined }) {
  const live = useStint()
  const now = useNowFor(live?.clock)
  const focus =
    live?.item.id === stint.id
      ? { focusedMin: focusedMinutes(live.clock, now), plannedMin: live.clock.plannedMin }
      : undefined
  return <StintFactsRow stint={stint} facts={stintFacts(stint, counts, focus)} />
}
