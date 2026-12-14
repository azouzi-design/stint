import type { MouseEvent } from 'react'
import type { Item, Project } from '@/data'
import { calendarItemView, itemAccessibleName, type LiveState } from '@/lib/calendar-item'
import type { DateKey } from '@/lib/dates'
import { CalendarRow, ItemIcon } from '@/ui/calendar-item'

export type ItemRowProps = {
  readonly item: Item
  readonly date: DateKey
  readonly projects: ReadonlyMap<string, Project>
  readonly selected: boolean
  /** The live Stint's id and whether it is running or paused, for its accessible name. */
  readonly liveId: string | null
  readonly liveStatus: LiveState
  /** 0 for the one row a roving list lets Tab reach, -1 for every other. */
  readonly tabIndex: 0 | -1
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
}

/** One item as a 20 tall row, the same look and the same names in a card and in the day popover. */
export function ItemRow({ item, date, projects, selected, liveId, liveStatus, tabIndex, onSelect }: ItemRowProps) {
  const view = calendarItemView(item, projects)
  const project = item.projectId === null ? undefined : projects.get(item.projectId)
  const projectName = project === undefined || project.deleted ? undefined : project.name
  return (
    <CalendarRow
      icon={<ItemIcon icon={view.icon} />}
      title={view.title}
      isUntitled={view.isUntitled}
      tint={view.tint}
      selected={selected}
      tabIndex={tabIndex}
      aria-label={itemAccessibleName(item, projectName, item.id === liveId ? liveStatus : undefined)}
      aria-current={selected ? 'true' : undefined}
      data-item={item.id}
      onClick={(event: MouseEvent<HTMLButtonElement>) => onSelect(date, item.id, event.currentTarget)}
    />
  )
}
