import { cn } from '@/lib/utils'

export type RatioProps = {
  /** `done/total` or `focused/planned`; a value with no slash is shown as it is. */
  readonly value: string
  /** `inverse` sits on a dark fill. */
  readonly tone?: 'default' | 'inverse'
}

/** A count over a total, the first number softer than the rest, as Figma draws it. */
export function Ratio({ value, tone = 'default' }: RatioProps) {
  const slash = value.indexOf('/')
  if (slash === -1) return <span>{value}</span>
  return (
    <span>
      <span className={cn(tone === 'inverse' ? 'text-ring' : 'text-foreground-tertiary')}>{value.slice(0, slash)}</span>
      {value.slice(slash)}
    </span>
  )
}
