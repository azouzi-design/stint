import type { StintStart } from '@/data'

type ParseResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: 'range' | 'format' }

const MIN_LENGTH = 1
const MAX_LENGTH = 600

// `1h45m`, or a number with an optional unit. A unit only counts when whitespace or the end follows it.
const COMPACT = /^(\d+)h(\d+)m(?=\s|$)/i
const SIMPLE = /^(\d+(?:[.,]\d+)?)(?: ?(hrs|hr|h|min|m)(?=\s|$)|(?=\s|$))/i

interface Token {
  /** Undefined when the token reads as a length but is not an allowed one. */
  readonly minutes: number | undefined
  readonly length: number
}

/** The length token at the start of a text, if it has one. */
function readToken(text: string): Token | undefined {
  const compact = COMPACT.exec(text)
  if (compact !== null) return { minutes: Number(compact[1]) * 60 + Number(compact[2]), length: compact[0].length }
  const simple = SIMPLE.exec(text)
  if (simple === null) return undefined
  const [token, digits, unit] = simple
  const [, decimals = ''] = digits.split(/[.,]/)
  const hours = unit?.toLowerCase().startsWith('h') === true
  if (decimals.length > (hours ? 1 : 0)) return { minutes: undefined, length: token.length }
  const value = Number(digits.replace(',', '.'))
  return { minutes: hours ? Math.round(value * 60) : value, length: token.length }
}

const inRange = (minutes: number): boolean => minutes >= MIN_LENGTH && minutes <= MAX_LENGTH

/** A length alone (`20`, `1.5h`, `1h45m`) as minutes, 1 to 600. */
export function parseDuration(text: string): ParseResult<number> {
  const trimmed = text.trim()
  const token = readToken(trimmed)
  if (token === undefined || token.length !== trimmed.length || token.minutes === undefined) return { ok: false, error: 'format' }
  return inRange(token.minutes) ? { ok: true, value: token.minutes } : { ok: false, error: 'range' }
}

/** What the start field's text starts: a leading length is the timecap and the rest is the name. */
export function parseStintStart(text: string): ParseResult<StintStart> {
  const trimmed = text.trim()
  const token = readToken(trimmed)
  if (token === undefined) return { ok: true, value: { plannedMin: null, title: trimmed === '' ? null : trimmed } }
  if (token.minutes === undefined) return { ok: false, error: 'format' }
  if (!inRange(token.minutes)) return { ok: false, error: 'range' }
  const rest = trimmed.slice(token.length).trim()
  return { ok: true, value: { plannedMin: token.minutes, title: rest === '' ? null : rest } }
}
