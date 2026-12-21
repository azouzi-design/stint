import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FixedNowContext, msUntilNextMinute, NowContext, ReadNowContext } from './clock-context'

export type NowProviderProps = {
  /** A fixed time for stories and tests; it never ticks, and a new value replaces the clock. */
  readonly now?: Date
  readonly children: ReactNode
}

/**
 * Holds the current minute and updates it on each minute boundary with one timeout chain. It keeps its state
 * inside and passes `children` through unchanged, so a tick renders only the components that read the clock.
 */
export function NowProvider({ now, children }: NowProviderProps) {
  const [ticked, setTicked] = useState(() => new Date())
  useEffect(() => {
    if (now !== undefined) return undefined
    let timer = 0
    const schedule = () => {
      timer = window.setTimeout(() => {
        setTicked(new Date())
        schedule()
      }, msUntilNextMinute(Date.now()))
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [now])
  const current = now ?? ticked
  const fixed = useRef(now)
  useEffect(() => {
    fixed.current = now
  }, [now])
  // One function for the provider's whole life, so reading the time in a click handler never renders anything.
  const [read] = useState(() => () => fixed.current ?? new Date())
  return (
    <FixedNowContext value={now}>
      <NowContext value={current}>
        <ReadNowContext value={read}>{children}</ReadNowContext>
      </NowContext>
    </FixedNowContext>
  )
}
