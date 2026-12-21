import type { StintItem } from '@/data'
import { formatMinutes } from '@/lib/dates'

/** A Stint's time range, shown and spoken: `09:00 - 09:50`, or `10:05 - now` while it is not finished. */
export function stintRangeLabel(stint: StintItem): { readonly label: string; readonly spoken: string } {
  const start = formatMinutes(stint.startMin)
  if (stint.endMin === null) return { label: `${start} - now`, spoken: `from ${start}` }
  const end = formatMinutes(stint.endMin)
  return { label: `${start} - ${end}`, spoken: `${start} to ${end}` }
}
