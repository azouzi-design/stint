import { Slider as SliderPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export type SliderProps = {
  readonly value: number
  readonly onValueChange: (value: number) => void
  /** Required: names the thumb for screen readers. */
  readonly 'aria-label': string
  /** How the value is spoken, such as `62%`. */
  readonly 'aria-valuetext'?: string
  readonly min?: number
  readonly max?: number
  readonly step?: number
  readonly className?: string
}

/** A 4 tall bar you drag. Arrows move one step, Page Up and Page Down ten, Home and End to the ends. */
export function Slider({ value, onValueChange, min = 0, max = 100, step = 1, className, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={[value]}
      onValueChange={([next]) => onValueChange(next)}
      min={min}
      max={max}
      step={step}
      className={cn('group relative flex h-20 min-w-0 touch-none items-center select-none', className)}
    >
      <SliderPrimitive.Track className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-4 bg-muted">
        <SliderPrimitive.Range className="absolute h-full rounded-4 bg-foreground" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={props['aria-label']}
        aria-valuetext={props['aria-valuetext']}
        className="block size-12 rounded-full bg-foreground opacity-0 outline-hidden group-hover:opacity-100 focus-visible:opacity-100 focus-visible:shadow-focus"
      />
    </SliderPrimitive.Root>
  )
}
