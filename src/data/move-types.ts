import type { DateKey, Minutes } from '@/lib/dates'

/** An item as shown on a day: a copy id for routine and event copies. */
export interface DayRef {
  readonly date: DateKey
  readonly id: string
}

/** Where a move lands. */
export interface MoveTarget {
  readonly date: DateKey
  readonly startMin: Minutes
}

/** Where a paste lands; a null start keeps the item's own time. */
export interface PasteTarget {
  readonly date: DateKey
  readonly startMin: Minutes | null
}

export type MoveError = 'not-found' | 'live-stint' | 'process-done' | 'process-past' | 'not-resizable' | 'not-cuttable'

/** The words announced for a refused move. */
export function moveErrorMessage(error: MoveError): string {
  switch (error) {
    case 'not-found':
      return 'That item is gone'
    case 'live-stint':
      return 'A running Stint stays where it is'
    case 'process-done':
      return 'A finished process cannot change day'
    case 'process-past':
      return 'A process cannot move to a past day'
    case 'not-resizable':
      return 'Only events and finished Stints can change length'
    case 'not-cuttable':
      return 'A process cannot be cut'
    default: {
      const unreachable: never = error
      return unreachable
    }
  }
}

export type Result<T, E> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E }
