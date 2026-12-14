import { MONTH } from './geometry'

/** The height of one card in design pixels when `rows` weeks share a scroll area `areaHeight` tall (never below the minimum). */
export function cardHeightOf(areaHeight: number, rows: number): number {
  return Math.max(MONTH.cardMin, (areaHeight - (rows - 1) * MONTH.gap) / rows)
}

/** How many 20 px rows fit in a card of this height; at least 2. */
export function cardSlots(cardHeight: number): number {
  return Math.max(2, Math.floor((cardHeight - (MONTH.header + MONTH.bottom) + MONTH.rowGap) / (MONTH.row + MONTH.rowGap)))
}

/** What a day shows: all its items when they fit, else the first `slots - 1` and `more` for a `+N items` row (`more` is 0 or 2 and up). */
export function fitDay(count: number, slots: number): { readonly shown: number; readonly more: number } {
  if (count <= slots) return { shown: count, more: 0 }
  return { shown: slots - 1, more: count - (slots - 1) }
}
