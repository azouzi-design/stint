import { findEvent, moveErrorMessage, moveItem, resizeItem, storedTimes, type DayRef } from '@/data'
import { movedMessage, NO_CHANGE_MESSAGE, resizedMessage } from '@/lib/announcements'
import type { DragOutcome } from '@/lib/drag'
import { announce } from '../announce'

/**
 * Saves a finished drag or resize and says what happened (spec 0015 AC-16). Returns where the item shows now, or
 * undefined when nothing changed or the change was refused (the words say why).
 */
export function applyDrop(outcome: Exclude<DragOutcome, { kind: 'click' }>, keepsTime: boolean): DayRef | undefined {
  if (outcome.kind === 'cancel') return undefined
  const series = findEvent(outcome.ref.id)?.repeat != null
  const before = storedTimes(outcome.ref.id)
  const result =
    outcome.kind === 'move' ? moveItem(outcome.ref, outcome.target) : resizeItem(outcome.ref, outcome.endMin)
  if (!result.ok) {
    announce(moveErrorMessage(result.error))
    return undefined
  }
  // Speak what the store holds now, not what was asked: the rules clamp and snap the request.
  const after = storedTimes(result.value.id)
  const same = before?.startMin === after?.startMin && before?.endMin === after?.endMin
  if (outcome.kind === 'move') {
    const stayed = same && result.value.date === outcome.ref.date
    announce(stayed ? NO_CHANGE_MESSAGE : movedMessage(result.value.date, keepsTime ? null : (after?.startMin ?? null), series))
  } else if (same || after?.endMin == null) {
    announce(NO_CHANGE_MESSAGE)
  } else {
    announce(resizedMessage(after.endMin))
  }
  return result.value
}
