import type { DateKey } from './dates'

/**
 * Finds the element a popup sits beside, looked up in the grid at call time: the opened item (or `other`, when the
 * popup moves to another one), else the opened day's column or card; null when the grid is gone.
 */
export type AnchorGetter = (other?: { readonly date: DateKey; readonly id: string }) => HTMLElement | null
