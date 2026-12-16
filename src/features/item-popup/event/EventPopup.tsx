import { useEffect, useLayoutEffect, useRef } from 'react'
import { deleteItem, updateEvent, type EventItem, type EventPatch, type RepeatKind } from '@/data'
import { formatLength } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Button } from '@/ui/Button'
import { IconButton } from '@/ui/IconButton'
import { Calendar1Icon } from '@/ui/icons/Calendar1Icon'
import { ChainLink4Icon } from '@/ui/icons/ChainLink4Icon'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { ChevronBottomIcon } from '@/ui/icons/ChevronBottomIcon'
import { ClockIcon } from '@/ui/icons/ClockIcon'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { DotGrid1x3HorizontalIcon } from '@/ui/icons/DotGrid1x3HorizontalIcon'
import { HourglassIcon } from '@/ui/icons/HourglassIcon'
import { RepeatIcon } from '@/ui/icons/RepeatIcon'
import { SquareArrowTopRightIcon } from '@/ui/icons/SquareArrowTopRightIcon'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { LinkField } from '@/ui/LinkField'
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/ui/Menu'
import { PopupShell, type PopupCloseReason } from '@/ui/PopupShell'
import { RichTextField } from '@/ui/RichTextField'
import { TimeSelect } from '@/ui/TimeSelect'
import { ProjectHeart } from '../ProjectHeart'
import { endOptions, lengthOptions, startOptions } from './times'

export type EventPopupProps = {
  /** The stored event (the series, when a repeat copy was opened). */
  readonly event: EventItem
  readonly open: boolean
  /** The id of the opened grid item, which a press does not dismiss. */
  readonly openId: string
  readonly getAnchor: () => HTMLElement | null
  /** Goes up to move focus back into the title. */
  readonly focusTitle: number
  readonly onClose: (reason: PopupCloseReason | 'delete') => void
  readonly onPressOutside?: () => void
  readonly returnFocus?: () => HTMLElement | null
}

type RepeatValue = RepeatKind | 'none'

const REPEATS: readonly { readonly value: RepeatValue; readonly label: string }[] = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const LETTERS: Record<RepeatKind, string> = { daily: 'D', weekly: 'W', monthly: 'M' }

// Tighter than a plain button (px 10, gap 8), so both times stay whole beside the longest length (`23h45m`).
const ROW_CONTROL = 'gap-4 px-8'
// Figma draws the popup's control icons darker than the usual `icon` gray.
const ICON = 'text-foreground-secondary'

/** The event popup (Figma `overlay-event`): every control saves as it changes. */
export function EventPopup({
  event,
  open,
  openId,
  getAnchor,
  focusTitle,
  onClose,
  onPressOutside,
  returnFocus,
}: EventPopupProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const askedFocus = useRef(focusTitle)
  useEffect(() => {
    if (askedFocus.current === focusTitle) return
    askedFocus.current = focusTitle
    const input = titleRef.current
    input?.focus()
    input?.setSelectionRange(input.value.length, input.value.length)
  }, [focusTitle])

  // A new time can move the event out of the grid's view, which would hide the popup and drop its focus: follow it,
  // before the popup measures its anchor again.
  const times = `${event.startMin}-${event.endMin}`
  const shownTimes = useRef(times)
  useLayoutEffect(() => {
    if (shownTimes.current === times) return
    shownTimes.current = times
    getAnchor()?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [getAnchor, times])

  const save = (patch: EventPatch) => updateEvent(event.id, patch)
  const length = event.endMin - event.startMin
  const repeat = event.repeat

  return (
    <PopupShell
      open={open}
      onOpenChange={(next, reason) => {
        if (!next) onClose(reason ?? 'outside')
      }}
      getAnchor={getAnchor}
      keepOpenOnItem={openId}
      onPressOutside={onPressOutside}
      returnFocus={returnFocus}
      initialFocus="[data-title]"
      icon={<Calendar1Icon filled />}
      title={event.title.trim() === '' ? 'untitled' : event.title}
      titleField={
        <input
          ref={titleRef}
          data-title=""
          type="text"
          aria-label="Title"
          autoComplete="off"
          placeholder="untitled"
          value={event.title}
          onChange={(change) => save({ title: change.target.value })}
          className="min-w-0 flex-1 truncate rounded-4 bg-transparent text-14 font-semibold outline-hidden placeholder:text-icon focus-visible:shadow-focus"
        />
      }
      closeIcon={<CrossLargeIcon />}
      actions={
        <>
          <ProjectHeart projectId={event.projectId} onChange={(projectId) => save({ projectId })} />
          <Menu>
            <MenuTrigger asChild>
              <IconButton aria-label="More actions" className={ICON} icon={<DotGrid1x3HorizontalIcon />} />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem
                icon={<TrashCanIcon />}
                onSelect={() => {
                  onClose('delete')
                  deleteItem(event.id)
                }}
              >
                Delete event
              </MenuItem>
            </MenuContent>
          </Menu>
        </>
      }
    >
      <LinkField
        aria-label="Link"
        placeholder="Add a link"
        value={event.link ?? ''}
        onChange={(link) => save({ link })}
        icon={<ChainLink4Icon />}
        openIcon={<SquareArrowTopRightIcon />}
      />
      <RichTextField
        key={event.id}
        aria-label="Notes"
        placeholder="Add notes"
        value={event.notes}
        onChange={(notes) => save({ notes })}
      />
      <div className="flex shrink-0 gap-6">
        <Menu>
          <MenuTrigger asChild>
            <Button icon={<HourglassIcon filled className={ICON} />} aria-label={`Length: ${formatLength(length)}`} className={cn(ROW_CONTROL, 'shrink-0')}>
              {formatLength(length)}
            </Button>
          </MenuTrigger>
          <MenuContent align="start" aria-label="Length" aria-labelledby={undefined}>
            <MenuRadioGroup
              value={String(length)}
              onValueChange={(value) => save({ endMin: event.startMin + Number(value) })}
            >
              {lengthOptions(event.startMin).map((option) => (
                <MenuRadioItem
                  key={option.value}
                  value={String(option.value)}
                  disabled={option.disabled}
                  checkIcon={<Checkmark1Icon />}
                >
                  {option.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild>
            <Button
              icon={<RepeatIcon className={ICON} />}
              aria-label={`Repeat: ${repeat ?? 'off'}`}
              className={cn(ROW_CONTROL, 'shrink-0', repeat === null && 'gap-0')}
            >
              {repeat === null ? '' : LETTERS[repeat]}
            </Button>
          </MenuTrigger>
          <MenuContent align="start" aria-label="Repeat" aria-labelledby={undefined}>
            <MenuRadioGroup
              value={repeat ?? 'none'}
              onValueChange={(value) => save({ repeat: value === 'none' ? null : (value as RepeatKind) })}
            >
              {REPEATS.map((option) => (
                <MenuRadioItem key={option.value} value={option.value} checkIcon={<Checkmark1Icon />}>
                  {option.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <TimeSelect
          aria-label="Start"
          className={cn(ROW_CONTROL, 'flex-1')}
          value={event.startMin}
          options={startOptions(event.startMin)}
          // The length stays; an end past midnight stops at midnight.
          onChange={(startMin) => save({ startMin, endMin: startMin + length })}
          icon={<ClockIcon className={ICON} />}
          chevron={<ChevronBottomIcon className={ICON} />}
          checkIcon={<Checkmark1Icon />}
        />
        <TimeSelect
          aria-label="End"
          className={cn(ROW_CONTROL, 'flex-1')}
          value={event.endMin}
          options={endOptions(event.startMin, event.endMin)}
          onChange={(endMin) => save({ endMin })}
          icon={<ClockIcon className={ICON} />}
          chevron={<ChevronBottomIcon className={ICON} />}
          checkIcon={<Checkmark1Icon />}
        />
      </div>
    </PopupShell>
  )
}
