import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'

export const NowContext = createContext<Date | null>(null)
export const ReadNowContext = createContext<(() => Date) | null>(null)
/** The fixed time of a story or test; undefined while the real clock runs. */
export const FixedNowContext = createContext<Date | undefined>(undefined)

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

/** A stable function that returns the exact time when called; reading it never renders anything on a tick. */
export function useReadNow(): () => Date {
  const read = useContext(ReadNowContext)
  if (read === null) throw new Error('useReadNow needs a NowProvider above it')
  return read
}

const MS_PER_SECOND = 1000
const TIMER_MARGIN_MS = 50

/** Calls `read`. `changes` are what makes an earlier reading stale. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the changes only key the memo
function readAfter(read: () => Date, ..._changes: readonly unknown[]): Date {
  return read()
}

/**
 * The current time for something that changes with `key` (a clock): read again on each minute tick and whenever
 * `key` changes, so a pause or an extend between two ticks never computes against an old minute. `at` (ms) asks for
 * one more read at that instant, for what changes between ticks (time running out).
 */
export function useNowFor(key: unknown, at?: number): Date {
  const tick = useMinuteNow()
  const read = useReadNow()
  const fixed = useContext(FixedNowContext)
  const [reached, setReached] = useState<number>()
  useEffect(() => {
    if (fixed !== undefined || at === undefined || at <= Date.now()) return undefined
    // A little late on purpose: a timer that fires early would read the moment before.
    const timer = window.setTimeout(() => setReached(at), at - Date.now() + TIMER_MARGIN_MS)
    return () => window.clearTimeout(timer)
  }, [fixed, at])
  // The changes are arguments, so the compiler's memoization reads again when any of them does.
  const exact = readAfter(read, tick, key, reached)
  // A fixed clock is taken as rendered: `read` only learns a new value after the render.
  return fixed ?? exact
}


/** Calls `onChange` on each second boundary, and as soon as a hidden or unfocused tab is seen again. */
function subscribeSeconds(onChange: () => void): () => void {
  let timer = 0
  const schedule = () => {
    timer = window.setTimeout(
      () => {
        onChange()
        schedule()
      },
      MS_PER_SECOND - (Date.now() % MS_PER_SECOND),
    )
  }
  schedule()
  document.addEventListener('visibilitychange', onChange)
  window.addEventListener('focus', onChange)
  return () => {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', onChange)
    window.removeEventListener('focus', onChange)
  }
}

const subscribeNothing = (): (() => void) => () => {}

const currentSecond = (): number => Math.floor(Date.now() / MS_PER_SECOND) * MS_PER_SECOND

/**
 * The current time to the second, ticking while `enabled`. Only the Stint bar and the time's up screen call it, so
 * the grid stays on its minute tick. A fixed clock (stories) is returned as is. It is never older than the last
 * change of `key`, so right after a start or an extend the countdown does not read a second too many.
 */
export function useSecondNow(enabled: boolean, key?: unknown): Date {
  const fixed = useContext(FixedNowContext)
  const changed = useNowFor(key)
  const second = useSyncExternalStore(enabled && fixed === undefined ? subscribeSeconds : subscribeNothing, currentSecond)
  return fixed ?? new Date(Math.max(second, changed.getTime()))
}
