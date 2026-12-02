import { eachDayOfInterval, format, getDate, getDaysInMonth, max, min, parseISO } from 'date-fns'
import type { RoutineRule } from '../types'

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

/** Scheduled dates of a rule within [from, to] (inclusive), minus skipped ones. */
export function ruleDates(rule: RoutineRule, from: Date, to: Date): string[] {
  const start = parseISO(rule.start)
  const lo = max([start, from])
  const hi = rule.end ? min([parseISO(rule.end), to]) : to
  if (lo > hi) return []
  const startDow = start.getDay()
  const startDom = getDate(start)
  return eachDayOfInterval({ start: lo, end: hi })
    .filter((d) => {
      if (rule.repeat === 'daily') return true
      if (rule.repeat === 'weekly') return d.getDay() === startDow
      return getDate(d) === Math.min(startDom, getDaysInMonth(d)) // monthly, clamped to short months
    })
    .map(ymd)
    .filter((date) => !rule.skip.includes(date))
}

/** 'day:2026-11-12' → '2026-11-12' (null for weekly/monthly containers) */
export const containerDate = (container: string) => (container.startsWith('day:') ? container.slice(4) : null)

/**
 * Id of a rule's copy for a date: the same on every device (a hash of rule + date, shaped as a
 * UUID), so copies generated on two devices (or in two tabs) are one row, not duplicates.
 */
export function routineCopyId(ruleId: string, date: string): string {
  const str = `${ruleId}|${date}`
  // cyrb128: a small, well-mixed 128-bit string hash.
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i)
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067)
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233)
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213)
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179)
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067)
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233)
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213)
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179)
  h1 ^= h2 ^ h3 ^ h4
  h2 ^= h1
  h3 ^= h1
  h4 ^= h1
  const hex = [h1, h2, h3, h4].map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('')
  const variant = ((parseInt(hex[16], 16) & 3) | 8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20)}`
}
