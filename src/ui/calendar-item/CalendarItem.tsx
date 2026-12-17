import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { softTextClass } from './soft-text'

/** The fill of a calendar item: a project color, or `muted` for no project. */
export type CalendarTint = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'violet' | 'pink' | 'muted'

/** The state of a Stint: `running` is black and `paused` gray, whatever the tint. */
export type CalendarTone = 'default' | 'running' | 'paused'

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
  /** Overrides the tint; defaults to `default`. */
  readonly tone?: CalendarTone
  /** Words before the title, such as `(paused) `. */
  readonly titlePrefix?: string
  readonly selected?: boolean
}

const BASE =
  'relative block w-full overflow-hidden rounded-4 text-left text-13 text-foreground outline-hidden focus-visible:shadow-focus'

/** The fill, text color and selected ring of an item. */
function surfaceClass(tone: CalendarTone, tint: CalendarTint, selected: boolean | undefined): string {
  const ring = selected === true && 'inset-ring-1'
  switch (tone) {
    case 'default':
      return cn(TINT_CLASS[tint], ring, 'inset-ring-foreground')
    case 'running':
      return cn('bg-inverse text-inverse-foreground', ring, 'inset-ring-inverse-foreground')
    case 'paused':
      return cn('bg-muted text-foreground-tertiary', ring, 'inset-ring-foreground')
    default: {
      const unreachable: never = tone
      return unreachable
    }
  }
}

function TitleLine({
  icon,
  title,
  isUntitled,
  tone = 'default',
  titlePrefix,
  untitledClass = 'text-foreground-tertiary',
  doneClass,
  className,
}: Pick<CalendarItemProps, 'icon' | 'title' | 'isUntitled' | 'tone' | 'titlePrefix'> & {
  readonly untitledClass?: string
  /** Set for a done item: its struck through look. */
  readonly doneClass?: string
  readonly className?: string
}) {
  return (
    <span className={cn('flex h-14 min-w-0 shrink-0 items-center gap-4', className)}>
      <span
        aria-hidden
        className={cn(
          'flex size-14 shrink-0 items-center justify-center *:size-full',
          tone === 'running' ? 'text-inverse-foreground' : 'text-icon',
        )}
      >
        {icon}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate leading-14',
          isUntitled === true && tone === 'default' && untitledClass,
          doneClass,
        )}
      >
        {titlePrefix}
        {/* A blank item may bring its own words (a reminder says `Reminder`). */}
        {isUntitled === true && title.trim() === '' ? 'untitled' : title}
      </span>
    </span>
  )
}

/** A calendar item as a block: as tall as its length, the title line at the top and any chips at the bottom left. */
export function CalendarBlock({
  icon,
  title,
  isUntitled,
  tint,
  tone = 'default',
  titlePrefix,
  selected,
  chips,
  resizable,
  className,
  ...props
}: CalendarItemProps & { readonly chips?: ReactNode; readonly resizable?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(BASE, 'flex h-full flex-col items-stretch justify-start px-4 pt-3', surfaceClass(tone, tint, selected), className)}
    >
      <TitleLine
        icon={icon}
        title={title}
        isUntitled={isUntitled}
        tone={tone}
        titlePrefix={titlePrefix}
        // The tertiary gray is below 4.5:1 on a project tint, so a tinted block steps one shade darker.
        untitledClass={tint === 'muted' ? undefined : 'text-foreground-secondary'}
      />
      {chips !== undefined && <span className="absolute bottom-4 left-4 flex gap-2">{chips}</span>}
      {/* The stretch zone along the bottom edge (spec 0015); the drag controller finds it by `data-resize`. */}
      {resizable === true && <span aria-hidden data-resize className="absolute inset-x-0 bottom-0 h-6 cursor-ns-resize" />}
    </button>
  )
}

export type CalendarRowProps = CalendarItemProps & {
  /** A note's body as one plain line under the title; makes the row a 40 tall note. */
  readonly bodyLine?: string
  /** A check mark over the icon slot, beside the button (a control cannot sit inside one). */
  readonly checkbox?: ReactNode
  /** Chips or a time at the right edge, hidden under 112 px. Never read aloud: the name says it. */
  readonly trailing?: ReactNode
  /** Strikes the title through. */
  readonly done?: boolean
}

/** A calendar item as a compact row: 20 tall, or 40 tall with a body line for a note. */
export function CalendarRow({
  icon,
  title,
  isUntitled,
  tint,
  tone = 'default',
  titlePrefix,
  selected,
  bodyLine,
  checkbox,
  trailing,
  done,
  className,
  ...props
}: CalendarRowProps) {
  // `false` counts as none, so a caller can pass `condition && <part />`.
  const hasCheckbox = checkbox !== undefined && checkbox !== false
  const row = (
    <button
      type="button"
      {...props}
      className={cn(
        BASE,
        '@container h-full px-4',
        bodyLine === undefined ? 'flex items-center gap-4' : 'pt-3',
        surfaceClass(tone, tint, selected),
        className,
      )}
    >
      <TitleLine
        // The checkbox covers the slot, which stays empty.
        icon={hasCheckbox ? null : icon}
        title={title}
        isUntitled={isUntitled}
        tone={tone}
        titlePrefix={titlePrefix}
        untitledClass={softTextClass(tint)}
        doneClass={done === true ? cn('line-through', softTextClass(tint)) : undefined}
        className={bodyLine === undefined ? 'flex-1 shrink' : undefined}
      />
      {bodyLine !== undefined && (
        <span className="mt-2 block truncate pl-18 text-12 leading-14 text-foreground-tertiary">{bodyLine}</span>
      )}
      {trailing !== undefined && trailing !== false && (
        <span aria-hidden className="hidden shrink-0 items-center @row-chips:flex">
          {trailing}
        </span>
      )}
    </button>
  )
  if (!hasCheckbox) return row
  return (
    <span className="relative block h-full w-full">
      {row}
      <span className="absolute top-1/2 left-4 flex size-14 -translate-y-1/2 items-center justify-center">{checkbox}</span>
    </span>
  )
}
