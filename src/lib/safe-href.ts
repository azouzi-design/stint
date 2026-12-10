const SAFE_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:', 'mailto:'])

/** Returns the URL only when it is http, https or mailto; anything else (javascript:, data:) gives undefined. */
export function safeHref(href: string): string | undefined {
  const trimmed = href.trim()
  if (!URL.canParse(trimmed)) return undefined
  return SAFE_PROTOCOLS.has(new URL(trimmed).protocol) ? trimmed : undefined
}
