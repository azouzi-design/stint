import { useEffect } from 'react'
import { chime, formatClock, notifyTimeUp, sessionClock, setAttentionFavicon, timeUpAt } from '../lib/session'
import { useNow } from '../lib/useNow'
import { useSettings } from '../lib/settings'
import { useStore } from '../store'

const BASE_TITLE = document.title

/** Renders nothing: detects time-up, plays the chime, and drives the tab title + favicon. */
export function SessionController() {
  const session = useStore((s) => s.activeSession)
  const now = useNow(1000, !!session)
  const timeUp = !!session?.timeUpAt
  const tabTimer = useSettings((s) => s.tabTimer)

  // One timeout for the exact end time. A single timeout (unlike a repeating timer) isn't
  // heavily throttled in background tabs.
  useEffect(() => {
    if (!session || session.pausedAt || session.timeUpAt) return
    const at = timeUpAt(session)
    if (at === null) return // no timecap
    const t = setTimeout(() => useStore.getState().markTimeUp(), Math.max(0, at - Date.now()))
    return () => clearTimeout(t)
  }, [session])

  useEffect(() => {
    if (!timeUp) return
    chime()
    setAttentionFavicon(true)
    const { activeSession, items } = useStore.getState()
    const item = items.find((i) => i.id === activeSession?.itemId)
    const notification = notifyTimeUp(activeSession?.plannedMin ?? null, item?.type === 'session' ? item.title : undefined)
    // Done / extend in the app: the notification is no longer relevant.
    return () => {
      setAttentionFavicon(false)
      notification?.close()
    }
  }, [timeUp])

  useEffect(() => {
    if (!session) {
      document.title = BASE_TITLE
      return
    }
    const { displayMs, phase } = sessionClock(session, now)
    // Time's up always flashes the tab (it's the alert); the running timer only if the setting is on.
    if (phase === 'timeUp') document.title = Math.floor(now / 1000) % 2 ? "Time's up · Stint" : "● Time's up"
    else if (!tabTimer) document.title = BASE_TITLE
    else document.title = `${phase === 'paused' ? 'Paused · ' : ''}${formatClock(displayMs)} · Stint`
  }, [session, now, tabTimer])

  return null
}
