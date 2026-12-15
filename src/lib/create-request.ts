import type { DateKey, Minutes } from './dates'

/** A click on an empty spot of a grid: the day, the 15 minute slot, and the pointer in viewport pixels. */
export interface CreateRequest {
  readonly date: DateKey
  readonly minute: Minutes
  readonly point: { readonly x: number; readonly y: number }
}

/** A new item a grid should select, focus and open once it shows up in its items. */
export interface RevealTarget {
  readonly date: DateKey
  readonly id: string
}
