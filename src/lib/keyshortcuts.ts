const KEY_NAMES: Readonly<Record<string, string>> = {
  '⌘': 'Meta',
  '⌥': 'Alt',
  '⇧': 'Shift',
  '⌃': 'Control',
  esc: 'Escape',
  ctrl: 'Control',
}

const toKeyName = (key: string, apple: boolean): string => {
  if (key === 'Mod') return apple ? 'Meta' : 'Control'
  return KEY_NAMES[key.toLowerCase()] ?? KEY_NAMES[key] ?? key
}

/**
 * Turns a shortcut (`⌘+P`, `C`, `⌘+esc`, `Mod+P`) into an `aria-keyshortcuts` value (`Meta+P`).
 * `Mod` means Meta on Apple platforms and Control elsewhere.
 */
export function toAriaKeyshortcuts(shortcut: string, apple = true): string {
  return shortcut
    .split('+')
    .map((key) => key.trim())
    .filter((key) => key.length > 0)
    .map((key) => toKeyName(key, apple))
    .join('+')
}

const SHOWN_NAMES: Readonly<Record<string, string>> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Escape: 'Esc',
}

/** How a binding's keys read on a chip: `⌘P` on Apple platforms, `Ctrl P` elsewhere, `←`, `→`, `Esc` for named keys. */
export function formatShortcut(keys: string, apple: boolean): string {
  const parts = keys.split('+').map((key) => key.trim()).filter((key) => key.length > 0)
  const shown = parts.map((key) => {
    if (key === 'Mod') return apple ? '⌘' : 'Ctrl'
    if (key === 'Ctrl' || key === 'Control') return apple ? '⌃' : 'Ctrl'
    if (key === 'Alt') return apple ? '⌥' : 'Alt'
    if (key === 'Shift') return apple ? '⇧' : 'Shift'
    return SHOWN_NAMES[key] ?? key.toUpperCase()
  })
  return apple ? shown.join('') : shown.join(' ')
}

/** True for macOS, iOS and iPadOS platform strings (`navigator.platform` or `userAgentData.platform`). */
export function isApplePlatform(platform: string): boolean {
  return /mac|iphone|ipad|ipod/i.test(platform)
}
