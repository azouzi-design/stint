/** Clamps a value to 0 through 100 and rounds it to a whole percent; non numbers become 0. */
export function toPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(Math.min(100, Math.max(0, value)))
}
