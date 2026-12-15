import { formatLength, formatMinutes, type Minutes } from '@/lib/dates'

export type TimeChoice = { readonly value: Minutes; readonly label: string }
export type LengthChoice = { readonly value: Minutes; readonly label: string; readonly disabled: boolean }

const STEP_MIN = 15
const DAY_END_MIN = 1440
const LENGTHS: readonly Minutes[] = [15, 30, 45, 60, 90, 120]

/** The 15 minute steps from `first` to `last`, with `current` put in order when it is off them. */
function steps(first: Minutes, last: Minutes, current: Minutes): readonly Minutes[] {
  const from = Math.ceil(first / STEP_MIN) * STEP_MIN
  const onGrid = Array.from({ length: Math.max(0, Math.floor((last - from) / STEP_MIN) + 1) }, (_, i) => from + i * STEP_MIN)
  return onGrid.includes(current) ? onGrid : [...onGrid, current].sort((a, b) => a - b)
}

/** Start times 00:00 to 23:45, plus the current start when it is off the grid. */
export function startOptions(startMin: Minutes): readonly TimeChoice[] {
  return steps(0, DAY_END_MIN - STEP_MIN, startMin).map((value) => ({ value, label: formatMinutes(value) }))
}

/** End times from 15 minutes after the start to 24:00, each with the length it gives. */
export function endOptions(startMin: Minutes, endMin: Minutes): readonly TimeChoice[] {
  return steps(startMin + STEP_MIN, DAY_END_MIN, endMin).map((value) => ({
    value,
    label: `${formatMinutes(value)} · ${formatLength(value - startMin)}`,
  }))
}

/** The preset lengths; one that would run past midnight is disabled. */
export function lengthOptions(startMin: Minutes): readonly LengthChoice[] {
  return LENGTHS.map((value) => ({ value, label: formatLength(value), disabled: startMin + value > DAY_END_MIN }))
}
