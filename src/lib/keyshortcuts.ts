const KEY_NAMES: Readonly<Record<string, string>> = {
  '⌘': 'Meta',
  '⌥': 'Alt',
  '⇧': 'Shift',
  '⌃': 'Control',
  esc: 'Escape',
}

const toKeyName = (key: string): string => KEY_NAMES[key.toLowerCase()] ?? KEY_NAMES[key] ?? key

/** Turns a shown shortcut (`⌘+P`, `C`, `⌘+esc`) into an `aria-keyshortcuts` value (`Meta+P`). */
export function toAriaKeyshortcuts(shortcut: string): string {
  return shortcut
    .split('+')
    .map((key) => key.trim())
    .filter((key) => key.length > 0)
    .map(toKeyName)
    .join('+')
}
