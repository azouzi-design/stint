// The real clock paths of the time hooks, on fake timers. Stories pin a fixed clock, which skips all of them.
// Runs in the `hooks` project (a browser, with React Compiler, as the app is built).
import { act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NowProvider } from './clock'
import { useNowFor, useReadNow, useSecondNow } from './clock-context'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** 10:00:00.400, off both the second and the minute boundary. */
const START = new Date(2026, 11, 17, 10, 0, 0, 400).getTime()
const at = (ms: number): number => START + ms
/** The provider's own minute timer, present under the real clock whatever the hook under test does. */
const PROVIDER_TIMERS = 1

type SecondProps = { readonly enabled: boolean; readonly clockKey?: string }
type ForProps = { readonly clockKey?: string; readonly until?: number }
type Seen = { readonly onValue: (ms: number) => void }

function SecondProbe({ enabled, clockKey, onValue }: SecondProps & Seen) {
  const now = useSecondNow(enabled, clockKey)
  useEffect(() => onValue(now.getTime()))
  return null
}

function ForProbe({ clockKey, until, onValue }: ForProps & Seen) {
  const now = useNowFor(clockKey, until)
  useEffect(() => onValue(now.getTime()))
  return null
}

let unmountLast = () => {}

/** Renders a probe under a NowProvider and keeps what each of its renders read. */
function mount<P extends object>(Probe: (props: P & Seen) => null, initial: P, fixed?: Date) {
  const seen: number[] = []
  const onValue = (ms: number) => void seen.push(ms)
  const root = createRoot(document.createElement('div'))
  const rerender = (props: P) =>
    act(() =>
      root.render(
        <NowProvider now={fixed}>
          <Probe {...props} onValue={onValue} />
        </NowProvider>,
      ),
    )
  rerender(initial)
  unmountLast = () => act(() => root.unmount())
  return { rerender, value: () => seen.at(-1), renders: () => seen.length }
}

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
/** Moves the clock without running any timer, as for a tab that slept. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(START)
})

afterEach(() => {
  unmountLast()
  unmountLast = () => {}
  vi.useRealTimers()
})

describe('useSecondNow', () => {
  it('reads again on each second boundary while enabled', () => {
    const hook = mount(SecondProbe, { enabled: true })
    expect(hook.value()).toBe(START)
    advance(599)
    expect(hook.value()).toBe(START)
    advance(1)
    expect(hook.value()).toBe(at(600))
    advance(999)
    expect(hook.value()).toBe(at(600))
    advance(1)
    expect(hook.value()).toBe(at(1600))
  })

  it('does not tick while disabled, and stops ticking when it becomes disabled', () => {
    const hook = mount(SecondProbe, { enabled: false })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS)
    advance(5000)
    expect(hook.renders()).toBe(1)

    hook.rerender({ enabled: true })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS + 1)
    advance(2000)

    hook.rerender({ enabled: false })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS)
    const renders = hook.renders()
    advance(5000)
    expect(hook.renders()).toBe(renders)
  })

  it.each([
    ['visibilitychange', document],
    ['focus', window],
  ] as const)('reads again at once on %s, without waiting for a timer', (type, target) => {
    const hook = mount(SecondProbe, { enabled: true })
    sleep(30_000)
    act(() => void target.dispatchEvent(new Event(type)))
    expect(hook.value()).toBe(at(29_600))
  })

  it.each([true, false])('is never older than the last change of key (enabled: %s)', (enabled) => {
    const hook = mount(SecondProbe, { enabled, clockKey: 'started' })
    advance(300)
    hook.rerender({ enabled, clockKey: 'extended' })
    // The whole second is 10:00:00.000, older than the change: a countdown would show one second too many.
    expect(hook.value()).toBe(at(300))
  })

  it('returns a fixed clock as is, with no timer', () => {
    const fixed = new Date(2026, 0, 5, 9, 30, 15, 250)
    const hook = mount(SecondProbe, { enabled: true }, fixed)
    expect(vi.getTimerCount()).toBe(0)
    advance(5000)
    expect(hook.value()).toBe(fixed.getTime())
    expect(hook.renders()).toBe(1)
  })
})

describe('useNowFor', () => {
  it('reads again on each minute tick', () => {
    const hook = mount(ForProbe, {})
    advance(59_600)
    expect(hook.value()).toBe(at(59_600))
  })

  it('reads again when key changes between two ticks', () => {
    const hook = mount(ForProbe, { clockKey: 'running' })
    advance(20_000)
    expect(hook.value()).toBe(START)
    hook.rerender({ clockKey: 'paused' })
    expect(hook.value()).toBe(at(20_000))
  })

  it('renders again just after `at`', () => {
    const until = at(10_000)
    const hook = mount(ForProbe, { until })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS + 1)
    advance(10_049)
    expect(hook.value()).toBe(START)
    advance(1)
    expect(hook.value()).toBe(until + 50)
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS)
  })

  it('waits for the new instant only, when `at` moves', () => {
    const hook = mount(ForProbe, { until: at(10_000) })
    hook.rerender({ until: at(30_000) })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS + 1)
    advance(10_050)
    expect(hook.value()).toBe(START)
    advance(20_000)
    expect(hook.value()).toBe(at(30_050))
  })

  it.each([
    ['past', at(-1)],
    ['present', START],
    ['missing', undefined],
  ])('sets no timer when `at` is %s', (_, until) => {
    mount(ForProbe, { until })
    expect(vi.getTimerCount()).toBe(PROVIDER_TIMERS)
  })

  it('returns a fixed clock and sets no timer for a later `at`', () => {
    const fixed = new Date(START)
    const hook = mount(ForProbe, { until: at(10_000) }, fixed)
    expect(vi.getTimerCount()).toBe(0)
    advance(20_000)
    expect(hook.value()).toBe(START)
    expect(hook.renders()).toBe(1)
  })
})

describe('useReadNow', () => {
  it('reads the exact time when called, not the time of the last tick', () => {
    let read: (() => Date) | undefined
    function ReadProbe({ onRead }: { readonly onRead: (next: () => Date) => void } & Seen) {
      const next = useReadNow()
      useEffect(() => onRead(next))
      return null
    }
    mount(ReadProbe, { onRead: (next: () => Date) => void (read = next) })
    advance(12_345)
    expect(read?.().getTime()).toBe(at(12_345))
  })
})
