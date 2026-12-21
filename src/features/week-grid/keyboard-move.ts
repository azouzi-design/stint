/** What a key does to the focused item: move by days and minutes, or change a block's length by minutes. */
export type KeyboardMove =
  | { readonly kind: 'move'; readonly days: number; readonly minutes: number }
  | { readonly kind: 'resize'; readonly minutes: number }

const STEP = 15

/**
 * Spec 0015 AC-15: `Shift` with an arrow moves 15 minutes or a day, `Mod+Shift` with up or down changes a block's
 * length by 15 minutes. `Alt` stays the browser's, and plain arrows keep moving focus.
 */
export function keyboardMove(
  key: string,
  modifiers: { readonly shift: boolean; readonly mod: boolean; readonly alt: boolean },
): KeyboardMove | undefined {
  if (!modifiers.shift || modifiers.alt) return undefined
  if (modifiers.mod) {
    if (key === 'ArrowUp') return { kind: 'resize', minutes: -STEP }
    if (key === 'ArrowDown') return { kind: 'resize', minutes: STEP }
    return undefined
  }
  switch (key) {
    case 'ArrowUp':
      return { kind: 'move', days: 0, minutes: -STEP }
    case 'ArrowDown':
      return { kind: 'move', days: 0, minutes: STEP }
    case 'ArrowLeft':
      return { kind: 'move', days: -1, minutes: 0 }
    case 'ArrowRight':
      return { kind: 'move', days: 1, minutes: 0 }
    default:
      return undefined
  }
}
