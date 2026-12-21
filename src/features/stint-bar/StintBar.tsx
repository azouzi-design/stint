import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useReadNow, useScope, useSecondNow, useShortcut } from '@/app'
import {
  extendStint,
  findStint,
  finishTimeUp,
  isDiscardable,
  pauseStint,
  resumeStint,
  startStint,
  stintPhase,
  stopStint,
  timeUpInstant,
  useStint,
  useStintTaskCounts,
  type StintStart,
} from '@/data'
import { formatStintTime } from './format'
import { LiveBar } from './LiveBar'
import { StartField } from './StartField'
import { TimeUpBar } from './TimeUpBar'
import { TimeUpDialog } from './TimeUpDialog'

const MS_PER_MINUTE = 60_000

const spokenMinutes = (minutes: number): string => formatStintTime(minutes * MS_PER_MINUTE).spoken

/** True while focus sits in a popup or a menu: moving it to the bar would close that. */
const inOverlay = (): boolean => document.activeElement?.closest('[role="dialog"], [role="menu"]') != null

/**
 * The middle of the bottom bar: the start field, the running and paused bars, time's up and its screen. It owns the
 * Stint shortcuts and announces each change once.
 */
export function StintBar() {
  const live = useStint()
  const counts = useStintTaskCounts()
  const readNow = useReadNow()
  const now = useSecondNow(live !== undefined && live.clock.pausedAt === null, live?.clock)
  const phase = live === undefined ? undefined : stintPhase(live.clock, now)
  // The instant the current time's up began, which names it: each one opens the screen once.
  const ranOut = live !== undefined && phase === 'timeUp' ? timeUpInstant(live.clock) : undefined

  const [dismissed, setDismissed] = useState<number>()
  const open = ranOut !== undefined && dismissed !== ranOut
  useScope('time-up', open)

  const [message, setMessage] = useState('')
  const [announced, setAnnounced] = useState<number>()
  if (ranOut !== undefined && announced !== ranOut) {
    setAnnounced(ranOut)
    setMessage('Time’s up')
  }

  const fieldRef = useRef<HTMLInputElement>(null)
  // Pause or play while live, Extend in time's up.
  const primaryRef = useRef<HTMLButtonElement>(null)
  // Said once the screen has closed: it hides the rest of the page from screen readers while open.
  const pending = useRef<string | null>(null)

  const announce = (text: string) => {
    if (open) pending.current = text
    else setMessage(text)
  }

  const start = (value: StintStart) => {
    const id = flushSync(() => startStint(value, readNow()))
    if (id === undefined) return
    announce('Stint started')
    primaryRef.current?.focus()
  }

  const toggle = () => {
    if (live === undefined || phase === 'timeUp') return
    if (live.clock.pausedAt === null) {
      pauseStint(readNow())
      announce('Stint paused')
    } else {
      resumeStint(readNow())
      announce('Stint resumed')
    }
  }

  /** Stop, discard and Done: the Stint ends and the bar goes back to the empty field. */
  const end = () => {
    if (live === undefined) return
    const id = live.item.id
    const result = flushSync(() => {
      const at = readNow()
      if (stintPhase(live.clock, at) !== 'timeUp') return stopStint(at)
      finishTimeUp(at)
      return 'saved'
    })
    if (result === undefined) return
    announce(result === 'discarded' ? 'Stint discarded' : `Stint saved, ${spokenMinutes(findStint(id)?.focusedMin ?? 0)} focused`)
    // The screen places focus itself as it closes; an open popup keeps it.
    if (!open && !inOverlay()) fieldRef.current?.focus()
  }

  const extend = (minutes: number) => {
    announce(`${spokenMinutes(minutes)} added`)
    extendStint(minutes, readNow())
  }

  const onClosed = (before: HTMLElement | null) => {
    if (before?.isConnected === true) before.focus({ preventScroll: true })
    else (primaryRef.current ?? fieldRef.current)?.focus()
    if (pending.current !== null) setMessage(pending.current)
    pending.current = null
  }

  useShortcut('stint.start', () => {
    if (live === undefined) fieldRef.current?.focus()
    else if (phase === 'timeUp') setDismissed(undefined)
    else primaryRef.current?.focus()
  })
  // Kept on in time's up, where it does nothing, so the browser never prints while a Stint is live.
  useShortcut('stint.pause', toggle, live !== undefined)
  useShortcut('stint.stop', end, live !== undefined)

  return (
    <div data-stint-bar className="w-full">
      {live === undefined ? (
        <StartField ref={fieldRef} onStart={start} />
      ) : phase === 'timeUp' ? (
        <TimeUpBar ref={primaryRef} onExtend={() => setDismissed(undefined)} onDone={end} />
      ) : (
        <LiveBar
          ref={primaryRef}
          clock={live.clock}
          now={now}
          discardable={isDiscardable(live.clock, now, live.item.notes !== null || (counts.get(live.item.id)?.total ?? 0) > 0)}
          onToggle={toggle}
          onStop={end}
        />
      )}
      {/* Always mounted, so it closes (and places focus) the same way however the Stint ends. */}
      <TimeUpDialog
        open={open}
        title={live?.item.title ?? null}
        plannedMin={live?.clock.plannedMin ?? 0}
        onHide={() => setDismissed(ranOut)}
        onExtend={extend}
        onDone={end}
        onClosed={onClosed}
      />
      {/* Outside the parts that swap per state, so it survives every change. */}
      <p role="status" className="sr-only">
        {message}
      </p>
    </div>
  )
}
