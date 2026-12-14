import { createContext, useContext } from 'react'

export const NowContext = createContext<Date | null>(null)
export const ReadNowContext = createContext<(() => Date) | null>(null)

/** The current time, updated once a minute; only the components that call it render again on a tick. */
export function useMinuteNow(): Date {
  const now = useContext(NowContext)
  if (now === null) throw new Error('useMinuteNow needs a NowProvider above it')
  return now
}

const MS_PER_MINUTE = 60_000

/** Milliseconds until the next minute boundary, never zero. */
export function msUntilNextMinute(nowMs: number): number {
  return MS_PER_MINUTE - (nowMs % MS_PER_MINUTE)
}

/** A stable function that returns the latest time when called; reading it never renders anything on a tick. */
export function useReadNow(): () => Date {
  const read = useContext(ReadNowContext)
  if (read === null) throw new Error('useReadNow needs a NowProvider above it')
  return read
}
