import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** The fill of a calendar item: a project color, or `muted` for no project. */
export type CalendarTint = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'violet' | 'pink' | 'muted'

// Written out in full so Tailwind sees every class.
const TINT_CLASS: Readonly<Record<CalendarTint, string>> = {
  red: 'bg-project-red-tint',
  orange: 'bg-project-orange-tint',
  yellow: 'bg-project-yellow-tint',
  green: 'bg-project-green-tint',
  teal: 'bg-project-teal-tint',
  blue: 'bg-project-blue-tint',
  violet: 'bg-project-violet-tint',
  pink: 'bg-project-pink-tint',
  muted: 'bg-muted',
}

export type CalendarItemProps = Omit<ComponentProps<'button'>, 'title' | 'children'> & {
  /** A 14 px icon. */
  readonly icon: ReactNode
  readonly title: string
  /** Shows `untitled` in the tertiary color. */
  readonly isUntitled?: boolean
  readonly tint: CalendarTint
  readonly selected?: boolean
}

const BASE =
  'relative block w-full overflow-hidden rounded-4 text-left text-13 text-foreground outline-hidden focus-visible:shadow-focus'

function TitleLine({ icon, title, isUntitled }: Pick<CalendarItemProps, 'icon' | 'title' | 'isUntitled'>) {
  return (
    <span className="flex h-14 min-w-0 items-center gap-4">
      <span aria-hidden className="flex size-14 shrink-0 items-center justify-center text-icon *:size-full">
        {icon}
      </span>
      <span className={cn('min-w-0 flex-1 truncate leading-14', isUntitled === true && 'text-foreground-tertiary')}>
        {isUntitled === true ? 'untitled' : title}
      </span>
    </span>
  )
}

/** A calendar item as a block: as tall as its length, the title line at the top. */
export function CalendarBlock({ icon, title, isUntitled, tint, selected, className, ...props }: CalendarItemProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        BASE,
        'h-full px-4 pt-3',
        TINT_CLASS[tint],
        selected === true && 'inset-ring-1 inset-ring-foreground',
        className,
      )}
    >
      <TitleLine icon={icon} title={title} isUntitled={isUntitled} />
    </button>
  )
}

export type CalendarRowProps = CalendarItemProps & {
  /** A note's body as one plain line under the title; makes the row a 40 tall note. */
  readonly bodyLine?: string
}

/** A calendar item as a compact row: 20 tall, or 40 tall with a body line for a note. */
export function CalendarRow({
  icon,
  title,
  isUntitled,
  tint,
  selected,
  bodyLine,
  className,
  ...props
}: CalendarRowProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        BASE,
        'h-full px-4',
        bodyLine === undefined ? 'flex items-center' : 'pt-3',
        TINT_CLASS[tint],
        selected === true && 'inset-ring-1 inset-ring-foreground',
        className,
      )}
    >
      <TitleLine icon={icon} title={title} isUntitled={isUntitled} />
      {bodyLine !== undefined && (
        <span className="mt-2 block truncate pl-18 text-12 leading-14 text-foreground-tertiary">{bodyLine}</span>
      )}
    </button>
  )
}
