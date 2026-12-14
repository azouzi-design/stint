/** The month view's sizes in design pixels (the 14 px root of design.md); a unit test keeps them equal to `src/index.css`. */
export const MONTH = {
  /** The space between two cards, sideways and down. */
  gap: 8,
  /** The day number's strip at the top of a card. */
  header: 40,
  /** The shortest a card may be before the grid scrolls: the header, two rows 2 apart and 4 below. */
  cardMin: 86,
  /** One item row. */
  row: 20,
  /** The space between two rows. */
  rowGap: 2,
  /** The space under the last row. */
  bottom: 4,
} as const

/** Turns screen pixels into design pixels for the page's root font size (14 px is the design). */
export function toDesignPx(px: number, rootFontSize: number): number {
  return (px * 14) / rootFontSize
}
