import type { PopupCloseReason } from '@/ui/PopupShell'

/** What the host hands every body besides its item. */
export type PopupBodyProps = {
  readonly open: boolean
  readonly getAnchor: () => HTMLElement | null
  /** Goes up to move focus back into the text field. */
  readonly focusTitle: number
  readonly onClose: (reason: PopupCloseReason | 'delete' | 'notes') => void
  readonly onPressOutside?: () => void
  readonly returnFocus?: () => HTMLElement | null
}
