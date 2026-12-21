import type { MouseEvent } from 'react'
import { setRoutineDone, updateTask, type Item, type Project, type TaskCounts } from '@/data'
import { calendarItemView, dragFacts, itemAccessibleName, rowFacts, stintFacts } from '@/lib/calendar-item'
import type { DateKey } from '@/lib/dates'
import { CalendarRow, ItemIcon, RowCheckbox, RowTrailing } from '@/ui/calendar-item'

export type ItemRowProps = {
  readonly item: Item
  readonly date: DateKey
  readonly projects: ReadonlyMap<string, Project>
  readonly selected: boolean
  /** The task counts of every Stint, for a Stint row's accessible name. */
  readonly stintCounts: ReadonlyMap<string, TaskCounts>
  /** 0 for the one row a roving list lets Tab reach, -1 for every other. */
  readonly tabIndex: 0 | -1
  readonly onSelect: (date: DateKey, id: string, button: HTMLButtonElement) => void
}

/** One item as a 20 tall row, the same look and the same names in a card and in the day popover. */
export function ItemRow({ item, date, projects, selected, stintCounts, tabIndex, onSelect }: ItemRowProps) {
  const view = calendarItemView(item, projects)
  const project = item.projectId === null ? undefined : projects.get(item.projectId)
  const projectName = project === undefined || project.deleted ? undefined : project.name
  // No live numbers: month rows never read the clock, so a live Stint's name leaves its focused time out.
  const facts = item.type === 'stint' ? stintFacts(item, stintCounts.get(item.id)) : undefined
  const row = rowFacts(item)
  return (
    <CalendarRow
      icon={<ItemIcon icon={view.icon} />}
      title={view.title}
      isUntitled={view.isUntitled}
      tint={view.tint}
      tone={facts?.tone}
      titlePrefix={facts?.tone === 'paused' ? '(paused) ' : undefined}
      selected={selected}
      tabIndex={tabIndex}
      aria-label={itemAccessibleName(item, projectName, facts)}
      aria-current={selected ? 'true' : undefined}
      data-item={item.id}
      {...dragFacts(item)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => onSelect(date, item.id, event.currentTarget)}
      done={row.done}
      checkbox={
        row.check !== undefined && (
          <RowCheckbox
            checked={row.check === 'done'}
            label={`Done: ${view.isUntitled ? 'untitled' : view.title}`}
            onCheckedChange={(done) =>
              item.type === 'routine' ? setRoutineDone(item.id, done) : updateTask(item.id, { done })
            }
          />
        )
      }
      trailing={
        (row.chips.length > 0 || row.timeLabel !== undefined) && (
          <RowTrailing chips={row.chips} timeLabel={row.timeLabel} tint={view.tint} />
        )
      }
    />
  )
}
