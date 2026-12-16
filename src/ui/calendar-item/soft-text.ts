import type { CalendarTint } from './CalendarItem'

/**
 * The quiet text color of a row. The tertiary gray is below 4.5:1 on a project tint, so a tinted item steps one shade
 * darker.
 */
export function softTextClass(tint: CalendarTint): string {
  return tint === 'muted' ? 'text-foreground-tertiary' : 'text-foreground-secondary'
}
