import { useEffect } from 'react'
import { isPhoneOrTablet } from '../lib/device'
import { useLeaveWarning, useTabPresence } from '../lib/leaveWarning'
import { alertedFor, formatClock, sessionClock, startTimeUpAlert, stopTimeUpAlert, timeUpAt } from '../lib/session'
import { useNow } from '../lib/useNow'
import { useStore } from '../store'

const BASE_TITLE = document.title

/** Marks time's up if the countdown has reached zero (whatever woke us: timer, tick, coming back). */
function checkTimeUp() {
  const a = useStore.getState().activeSession
  if (!a || a.pausedAt || a.timeUpAt) return
  const at = timeUpAt(a)
  if (at !== null && at <= Date.now()) useStore.getState().markTimeUp()
}

// Close the alert once the session moves on (extended, done, signed out), even when this view isn't mounted.
useStore.subscribe((s) => {
  const at = alertedFor()
  if (at && s.activeSession?.timeUpAt !== at) stopTimeUpAlert()
})

/** Renders nothing: detects time-up, plays the chime, and drives the tab title + favicon. */
export function SessionController() {
  const session = useStore((s) => s.activeSession)
  const now = useNow(1000, !!session)
  const timeUp = !!session?.timeUpAt

  // One timeout for the exact end time. A single timeout (unlike a repeating timer) isn't
  // heavily throttled in background tabs.
  useEffect(() => {
    if (!session || session.pausedAt || session.timeUpAt) return
    const at = timeUpAt(session)
    if (at === null) return // no timecap
    const t = setTimeout(() => useStore.getState().markTimeUp(), Math.max(0, at - Date.now()))
    return () => clearTimeout(t)
  }, [session])

  // Backups for that timeout, which can fire late or never: on macOS it doesn't count time asleep (a
  // 10 min nap = 10 min late), and frozen / throttled tabs skip it. Check on every tick and when the
  // page comes back (woken, refocused, unfrozen).
  useEffect(() => {
    if (session) checkTimeUp()
  }, [session, now])
  useEffect(() => {
    const events = ['visibilitychange', 'focus', 'pageshow', 'resume', 'online'] as const
    for (const e of events) (e === 'visibilitychange' || e === 'resume' ? document : window).addEventListener(e, checkTimeUp)
    return () => {
      for (const e of events) (e === 'visibilitychange' || e === 'resume' ? document : window).removeEventListener(e, checkTimeUp)
    }
  }, [])

  // The alarm only rings in an open tab: closing the last one while a Stint counts down asks first
  // (lib/leaveWarning.ts). Only on computers (phones just show the counter), and only while there's
  // a time's up still to come.
  useTabPresence()
  useLeaveWarning(!isPhoneOrTablet && !!session && session.plannedMin !== null && !session.pausedAt && !timeUp)

  // Time's up: sound, favicon and notification, once per time's up (an extended Stint alerts again).
  // Closing it is handled by the store subscription above.
  const timeUpKey = session?.timeUpAt ?? null
  useEffect(() => {
    if (!timeUpKey) return
    const { activeSession, items } = useStore.getState()
    const item = items.find((i) => i.id === activeSession?.itemId)
    startTimeUpAlert(timeUpKey, activeSession?.plannedMin ?? null, item?.type === 'session' ? item.title : undefined)
  }, [timeUpKey])

  useEffect(() => {
    if (!session) {
      document.title = BASE_TITLE
      return
    }
    const { displayMs, phase } = sessionClock(session, now)
    // The running timer is always in the tab title; time's up flashes it (it's the alert).
    if (phase === 'timeUp') document.title = Math.floor(now / 1000) % 2 ? "Time's up · Stint" : "● Time's up"
    else document.title = `${phase === 'paused' ? 'Paused · ' : ''}${formatClock(displayMs)} · Stint`
  }, [session, now])

  return null
}
