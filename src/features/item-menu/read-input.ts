import { snapDown, yToMinute } from '@/lib/time-grid'
import type { MenuInput } from './target'

/**
 * Reads what a right click or a focused element stands on from the grid's `data-*` attributes: the item, the day and the
 * view. `point` is the pointer, used in the week for the minute under it; undefined when there is none (keyboard).
 */
export function readInput(element: Element, point: { readonly x: number; readonly y: number } | undefined): MenuInput | undefined {
  const item = element.closest<HTMLElement>('[data-item]')
  const column = element.closest<HTMLElement>('[data-column]')
  const day = element.closest<HTMLElement>('[data-day]')
  const popover = element.closest<HTMLElement>('[data-popover-day]')
  const date = column?.dataset.column ?? popover?.dataset.popoverDay ?? day?.dataset.day
  if (date === undefined) return undefined
  const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 14
  const pointerMinute =
    column === null || column === undefined || point === undefined
      ? null
      : snapDown(yToMinute((point.y - column.getBoundingClientRect().top) / scale), 15)
  return { itemId: item?.dataset.item ?? null, date, view: column === null || column === undefined ? 'month' : 'week', pointerMinute }
}

/** The element a menu or key acted on, so focus can go back to it: the item, else its day. */
export function anchorElement(scope: ParentNode, input: MenuInput): HTMLElement | null {
  const days = scope.querySelectorAll<HTMLElement>(`[data-column="${CSS.escape(input.date)}"], [data-day="${CSS.escape(input.date)}"]`)
  const day = days[0] ?? null
  if (input.itemId === null) return day
  return day?.querySelector<HTMLElement>(`[data-item="${CSS.escape(input.itemId)}"]`) ?? day
}
