import { findEvent, moveErrorMessage, moveItem, resizeItem, type DayRef } from '@/data'
import { movedMessage, resizedMessage } from '@/lib/announcements'
import type { DragOutcome } from '@/lib/drag'
import { announce } from '../announce'

/**
 * Saves a finished drag or resize and says what happened (spec 0015 AC-16). Returns where the item shows now, or
 * undefined when nothing changed or the change was refused (the words say why).
 */
export function applyDrop(outcome: Exclude<DragOutcome, { kind: 'click' }>, keepsTime: boolean): DayRef | undefined {
  if (outcome.kind === 'cancel') return undefined
  const series = findEvent(outcome.ref.id)?.repeat != null
  const result =
    outcome.kind === 'move' ? moveItem(outcome.ref, outcome.target) : resizeItem(outcome.ref, outcome.endMin)
  if (!result.ok) {
    announce(moveErrorMessage(result.error))
    return undefined
  }
  announce(
    outcome.kind === 'move'
      ? movedMessage(outcome.target.date, keepsTime ? null : outcome.target.startMin, series)
      : resizedMessage(outcome.endMin),
  )
  return result.value
}
