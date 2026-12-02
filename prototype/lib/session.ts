import type { ActiveSession } from '../types'
import { useSettings } from './settings'

export type Phase = 'running' | 'paused' | 'timeUp'

/** Sessions stopped with less focus than this are discarded (no row is kept). */
export const MIN_SAVED_MS = 60_000

/** Focused time, remaining time (null without a timecap), the time to display and phase of a session at `now`. */
export function sessionClock(a: ActiveSession, now = Date.now()) {
  const start = Date.parse(a.startedAt)
  const end = a.timeUpAt ? Date.parse(a.timeUpAt) : now
  const pausedNow = a.pausedAt ? end - Date.parse(a.pausedAt) : 0
  const focusedMs = Math.max(0, end - start - a.pausedMs - pausedNow)
  const remainingMs = a.plannedMin === null ? null : Math.max(0, a.plannedMin * 60_000 - focusedMs)
  const phase: Phase = a.timeUpAt ? 'timeUp' : a.pausedAt ? 'paused' : 'running'
  // Capped sessions count down; uncapped ones count up.
  const displayMs = remainingMs ?? focusedMs
  return { focusedMs, remainingMs, displayMs, phase }
}

/** Wall-clock time at which a running session reaches zero (null without a timecap). */
export function timeUpAt(a: ActiveSession, now = Date.now()) {
  const { remainingMs } = sessionClock(a, now)
  return remainingMs === null ? null : now + remainingMs
}

/** Typed duration → minutes (1–600), or null. "20" / "20m" = minutes, "1h" / "1.5h" = hours. */
export function parseDuration(text: string): number | null {
  const m = text.trim().toLowerCase().match(/^(\d{1,3}(?:\.\d)?)\s*(m|min|h|hr)?$/)
  if (!m) return null
  const minutes = Math.round(Number(m[1]) * (m[2]?.startsWith('h') ? 60 : 1))
  return minutes >= 1 && minutes <= 600 ? minutes : null
}

/** 1_453_000 → "24:13", 3_725_000 → "1:02:05" */
export function formatClock(ms: number) {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}

// ─── Correcting a finished Stint ────────────────────────────────────────
// A Stint often runs on after the work stopped. Its start, end and focused time can be fixed afterwards;
// the three stay consistent, and the time spent paused is kept.

export interface Times {
  startedAt: string // ISO
  endedAt: string // ISO
  focusedMin: number
}

/** One edit: a new focused length (the end follows), or a new start / end clock time ('H:mm'). */
export type TimeEdit = { focusedMin: number } | { start: string } | { end: string }

const MIN = 60_000
const DAY = 24 * 60 * MIN
/** Longest span an edit can create (a longer one is a typo, e.g. an end typed before the start). */
const MAX_EDITED_SPAN = 16 * 60 * MIN

/** `iso`'s day at another clock time. */
function atClock(iso: string, time: string) {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(iso)
  d.setHours(h, m, 0, 0)
  return d.getTime()
}

/** The Stint's times after an edit, or null if it makes no sense (ends in the future, absurdly long). */
export function retime(t: Times, edit: TimeEdit, now = Date.now()): Times | null {
  let start = Date.parse(t.startedAt)
  let end = Date.parse(t.endedAt)
  const span = end - start
  const paused = Math.max(0, span - t.focusedMin * MIN)
  let focusedMin: number

  if ('focusedMin' in edit) {
    focusedMin = edit.focusedMin
    end = Math.max(end + (focusedMin - t.focusedMin) * MIN, start + focusedMin * MIN)
  } else {
    if ('start' in edit) start = atClock(t.startedAt, edit.start)
    else {
      end = atClock(t.startedAt, edit.end)
      if (end <= start) end += DAY // past midnight
    }
    const next = end - start
    if (next < MIN) return null
    // Whatever was added or cut is focused time; pauses stay (unless the Stint is now shorter than them).
    focusedMin = Math.round((next > paused ? next - paused : next) / MIN)
  }

  if (focusedMin < 1 || end > now || end - start > Math.max(span, MAX_EDITED_SPAN)) return null
  return { startedAt: new Date(start).toISOString(), endedAt: new Date(end).toISOString(), focusedMin }
}

// ─── Sound ─────────────────────────────────────────────────────────────
// A soft two-note chime made with Web Audio (no sound file). The context is
// created on the Start click, so browsers allow it to play later.
let audio: AudioContext | null = null

export function primeAudio() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}

export function chime() {
  if (!audio) return
  // Browsers may suspend an idle context during a long Stint: wake it (allowed after the Start click).
  if (audio.state !== 'running') audio.resume().catch(() => {})
  const t = audio.currentTime
  for (const [i, freq] of [659.25, 880].entries()) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    const start = t + i * 0.18
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.12, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 1.3)
  }
}

// ─── Desktop notification ──────────────────────────────────────────────
// A system notification at time's up, fired even when Stint is in front: the user must
// not miss it. Permission is asked on the Start click (Safari and Firefox require a click).
const canNotify = () => typeof window !== 'undefined' && 'Notification' in window

export function primeNotifications() {
  if (!canNotify() || Notification.permission !== 'default' || !useSettings.getState().notify) return
  Notification.requestPermission().catch(() => {})
}

function notifyTimeUp(at: string, plannedMin: number | null, title?: string): Notification | null {
  if (!canNotify() || Notification.permission !== 'granted' || !useSettings.getState().notify) return null
  try {
    const n = new Notification(title ? `Time's up · ${title}` : "Time's up", {
      body: plannedMin ? `Your ${plannedMin} min Stint is over.` : 'Your Stint is over.',
      // One tag per time's up. Reusing a tag makes the browser / macOS treat the next one as an update of
      // the last (no banner, no sound): the alert after an extend went missing. Tabs of the same browser
      // compute the same `at`, so they still share one notification.
      tag: `stint-time-up:${at}`,
      requireInteraction: true, // stays until dismissed (where the OS allows it)
    })
    n.onclick = () => {
      window.focus()
      n.close()
    }
    return n
  } catch {
    return null // phones: only service workers can show notifications
  }
}

// ─── Time's-up alert ───────────────────────────────────────────────────
// Sound + favicon + notification, once per time's up (keyed by its time): calling it again for the same
// one does nothing, so re-renders, React's dev double effects and late sync updates can't close and
// re-create the notification (which the OS would then show silently).
let alerted: { at: string; notification: Notification | null } | null = null

export function startTimeUpAlert(at: string, plannedMin: number | null, title?: string) {
  if (alerted?.at === at) return
  stopTimeUpAlert()
  chime()
  setAttentionFavicon(true)
  alerted = { at, notification: notifyTimeUp(at, plannedMin, title) }
}

/** The user responded (here or on another device): the alert is no longer relevant. */
export function stopTimeUpAlert() {
  if (!alerted) return
  setAttentionFavicon(false)
  alerted.notification?.close()
  alerted = null
}

export const alertedFor = () => alerted?.at ?? null

// ─── Tab highlight ─────────────────────────────────────────────────────
// Browsers can't highlight a tab directly: we change its title and favicon.
const ATTENTION_ICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#ff990a"/></svg>',
  )

export function setAttentionFavicon(on: boolean) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) return
  link.dataset.original ??= link.href
  link.href = on ? ATTENTION_ICON : link.dataset.original
}
