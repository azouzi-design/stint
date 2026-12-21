const pad = (value: number): string => String(value).padStart(2, '0')

const part = (value: number, unit: string): string | undefined => (value === 0 ? undefined : `${value} ${unit}${value === 1 ? '' : 's'}`)

/**
 * A Stint time as shown (`12:48`, `1:05:09`) and as spoken. A countdown (`left`) rounds up to the whole second, a
 * count up (`focused`) rounds down; negative reads as zero.
 */
export function formatStintTime(ms: number, mode: 'left' | 'focused' = 'focused'): { readonly shown: string; readonly spoken: string } {
  const round = mode === 'left' ? Math.ceil : Math.floor
  const total = Math.max(0, round(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const seconds = total % 60
  const shown = hours === 0 ? `${minutes}:${pad(seconds)}` : `${hours}:${pad(minutes)}:${pad(seconds)}`
  const spoken = [part(hours, 'hour'), part(minutes, 'minute'), part(seconds, 'second')].filter((text) => text !== undefined).join(' ')
  return { shown, spoken: spoken === '' ? '0 seconds' : spoken }
}
